import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Initial schema. Written as raw SQL because it touches Supabase-specific
 * objects TypeORM cannot model: auth.users FK + trigger, the custom access
 * token hook, RLS policies, the Realtime publication and Storage buckets.
 */
export class Init1765900000000 implements MigrationInterface {
  name = 'Init1765900000000';

  public async up(q: QueryRunner): Promise<void> {
    // ── Types ────────────────────────────────────────────────────────────
    await q.query(`create type public.user_role as enum ('employee', 'manager', 'admin')`);
    await q.query(`create type public.entry_status as enum ('pending', 'approved', 'corrected')`);

    // ── Tables ───────────────────────────────────────────────────────────
    await q.query(`
      create table public.profiles (
        id                  uuid primary key references auth.users(id) on delete cascade,
        name                text not null,
        email               text,
        role                public.user_role not null default 'employee',
        weekly_target_hours numeric(5,2) not null default 40 check (weekly_target_hours >= 0),
        avatar_path         text,
        created_at          timestamptz not null default now()
      )`);

    await q.query(`
      create table public.shifts (
        id            uuid primary key default gen_random_uuid(),
        user_id       uuid not null references public.profiles(id) on delete cascade,
        planned_start timestamptz not null,
        planned_end   timestamptz not null,
        location      text,
        cancelled_at  timestamptz,
        created_at    timestamptz not null default now(),
        constraint shifts_valid_range check (planned_end > planned_start)
      )`);
    await q.query(`create index shifts_user_start_idx on public.shifts (user_id, planned_start)`);

    await q.query(`
      create table public.time_entries (
        id              uuid primary key default gen_random_uuid(),
        user_id         uuid not null references public.profiles(id) on delete cascade,
        shift_id        uuid references public.shifts(id) on delete set null,
        clock_in        timestamptz not null,
        clock_out       timestamptz,
        status          public.entry_status not null default 'pending',
        corrected_by    uuid references public.profiles(id) on delete set null,
        correction_note text,
        created_at      timestamptz not null default now(),
        constraint time_entries_valid_range check (clock_out is null or clock_out > clock_in),
        constraint time_entries_correction_note check (status <> 'corrected' or correction_note is not null)
      )`);
    await q.query(`create index time_entries_user_clock_in_idx on public.time_entries (user_id, clock_in desc)`);
    // A user can have at most one open (running) entry — enforced by the DB, not just the API.
    await q.query(`create unique index time_entries_one_open_per_user on public.time_entries (user_id) where clock_out is null`);

    await q.query(`
      create table public.breaks (
        id            uuid primary key default gen_random_uuid(),
        time_entry_id uuid not null references public.time_entries(id) on delete cascade,
        start_at      timestamptz not null,
        end_at        timestamptz,
        constraint breaks_valid_range check (end_at is null or end_at > start_at)
      )`);
    await q.query(`create index breaks_entry_idx on public.breaks (time_entry_id)`);
    await q.query(`create unique index breaks_one_running_per_entry on public.breaks (time_entry_id) where end_at is null`);

    await q.query(`
      create table public.break_rules (
        id                     uuid primary key default gen_random_uuid(),
        min_work_minutes       int not null unique check (min_work_minutes > 0),
        required_break_minutes int not null check (required_break_minutes > 0)
      )`);

    // ── Profile row on signup ────────────────────────────────────────────
    await q.query(`
      create or replace function public.handle_new_user()
      returns trigger
      language plpgsql
      security definer set search_path = ''
      as $$
      begin
        insert into public.profiles (id, name, email)
        values (
          new.id,
          coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)),
          new.email
        );
        return new;
      end;
      $$`);
    await q.query(`
      create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_user()`);

    // ── JWT role claim (Supabase Custom Access Token Hook) ───────────────
    await q.query(`
      create or replace function public.custom_access_token_hook(event jsonb)
      returns jsonb
      language plpgsql
      stable
      as $$
      declare
        claims jsonb;
        found_role public.user_role;
      begin
        select role into found_role from public.profiles where id = (event->>'user_id')::uuid;
        claims := jsonb_set(event->'claims', '{user_role}', to_jsonb(coalesce(found_role, 'employee'::public.user_role)));
        return jsonb_set(event, '{claims}', claims);
      end;
      $$`);
    await q.query(`grant usage on schema public to supabase_auth_admin`);
    await q.query(`grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin`);
    await q.query(`revoke execute on function public.custom_access_token_hook(jsonb) from authenticated, anon, public`);
    await q.query(`grant select on table public.profiles to supabase_auth_admin`);

    // ── RLS ──────────────────────────────────────────────────────────────
    await q.query(`
      create or replace function public.is_admin()
      returns boolean
      language sql
      stable
      as $$ select coalesce(auth.jwt()->>'user_role', '') in ('admin', 'manager') $$`);

    for (const t of ['profiles', 'shifts', 'time_entries', 'breaks', 'break_rules']) {
      await q.query(`alter table public.${t} enable row level security`);
    }

    await q.query(`create policy "auth hook reads profiles" on public.profiles for select to supabase_auth_admin using (true)`);
    await q.query(`create policy "read own or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin())`);
    await q.query(`create policy "admin writes" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin())`);

    await q.query(`create policy "read own or admin" on public.shifts for select to authenticated using (user_id = auth.uid() or public.is_admin())`);
    await q.query(`create policy "admin writes" on public.shifts for all to authenticated using (public.is_admin()) with check (public.is_admin())`);

    await q.query(`create policy "read own or admin" on public.time_entries for select to authenticated using (user_id = auth.uid() or public.is_admin())`);
    await q.query(`create policy "admin writes" on public.time_entries for all to authenticated using (public.is_admin()) with check (public.is_admin())`);

    await q.query(`
      create policy "read own or admin" on public.breaks for select to authenticated using (
        public.is_admin() or exists (
          select 1 from public.time_entries e where e.id = time_entry_id and e.user_id = auth.uid()
        )
      )`);
    await q.query(`create policy "admin writes" on public.breaks for all to authenticated using (public.is_admin()) with check (public.is_admin())`);

    await q.query(`create policy "authenticated reads" on public.break_rules for select to authenticated using (true)`);
    await q.query(`create policy "admin writes" on public.break_rules for all to authenticated using (public.is_admin()) with check (public.is_admin())`);

    // ── Realtime (dashboard "who is clocked in" board) ───────────────────
    await q.query(`
      do $$ begin
        if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
          alter publication supabase_realtime add table public.time_entries;
        end if;
      end $$`);

    // ── Storage: private buckets, server writes with the service key ─────
    await q.query(`
      insert into storage.buckets (id, name, public)
      values ('avatars', 'avatars', false), ('exports', 'exports', false)
      on conflict (id) do nothing`);
    await q.query(`
      create policy "users read own avatar" on storage.objects for select to authenticated
      using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)`);
    await q.query(`
      create policy "admins read exports" on storage.objects for select to authenticated
      using (bucket_id = 'exports' and public.is_admin())`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`drop policy if exists "admins read exports" on storage.objects`);
    await q.query(`drop policy if exists "users read own avatar" on storage.objects`);
    await q.query(`
      do $$ begin
        if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'time_entries') then
          alter publication supabase_realtime drop table public.time_entries;
        end if;
      end $$`);
    await q.query(`drop trigger if exists on_auth_user_created on auth.users`);
    await q.query(`drop function if exists public.handle_new_user()`);
    await q.query(`drop function if exists public.custom_access_token_hook(jsonb)`);
    await q.query(`drop table if exists public.break_rules, public.breaks, public.time_entries, public.shifts, public.profiles cascade`);
    await q.query(`drop function if exists public.is_admin()`);
    await q.query(`drop type if exists public.entry_status`);
    await q.query(`drop type if exists public.user_role`);
  }
}
