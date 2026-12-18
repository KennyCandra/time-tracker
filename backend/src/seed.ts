/**
 * Demo data: 1 admin + 5 employees, two past weeks of shifts and time entries
 * (incl. overtime, late arrivals, a missed break, corrections), plus next week's
 * plan. Idempotent: re-running deletes the demo users first (cascades).
 *
 *   npm run seed
 */
import 'reflect-metadata';
import { env } from './config/env';
import { AppDataSource } from './data-source';
import { Break, BreakRule, Profile, Shift, TimeEntry, type EntryStatus, type UserRole } from './entities';
import { addDays, dayOfWeek, localTime, todayInAppTz } from './lib/dates';
import { supabaseAdmin } from './lib/supabase';

interface SeedUser {
  email: string;
  name: string;
  role: UserRole;
  /** Planned shift hours, Cairo local time. */
  shift: [start: string, end: string];
  location: string;
}

const USERS: SeedUser[] = [
  { email: 'admin@demo.com', name: 'Nour Admin', role: 'admin', shift: ['09:00', '17:00'], location: 'Cairo HQ' },
  { email: 'employee@demo.com', name: 'Omar Hassan', role: 'employee', shift: ['09:00', '17:00'], location: 'Cairo HQ' },
  { email: 'sara@demo.com', name: 'Sara Mostafa', role: 'employee', shift: ['08:00', '16:00'], location: 'Cairo HQ' },
  { email: 'youssef@demo.com', name: 'Youssef Adel', role: 'employee', shift: ['10:00', '18:00'], location: 'New Cairo Branch' },
  { email: 'mariam@demo.com', name: 'Mariam Khaled', role: 'employee', shift: ['09:00', '17:00'], location: 'Maadi Store' },
  { email: 'karim@demo.com', name: 'Karim Fathy', role: 'employee', shift: ['12:00', '20:00'], location: 'New Cairo Branch' },
];

/** Account used live in the demo video — gets history but no entry today. */
const DEMO_EMPLOYEE = 'employee@demo.com';
/** Clocked in 6 h 10 min ago with no break, so the break-rule warning shows right away. */
const BREAK_DEMO_EMPLOYEE = 'sara@demo.com';
const BREAK_DEMO_WORKED_MINUTES = 6 * 60 + 10;
const PAST_DAYS = 14;
const FUTURE_DAYS = 7;
const WEEKEND_DOW = new Set([5, 6]); // Friday, Saturday

// Deterministic PRNG so every seed run produces the same story.
let rngState = 20261216;
function rand(): number {
  rngState = (rngState * 1664525 + 1013904223) % 2 ** 32;
  return rngState / 2 ** 32;
}
const between = (min: number, max: number) => Math.round(min + rand() * (max - min));
const minutes = (n: number) => n * 60_000;

const isWorkday = (day: string) => !WEEKEND_DOW.has(dayOfWeek(day));

async function resetDemoUsers() {
  const emails = new Set(USERS.map((u) => u.email));
  const { data, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  for (const user of data.users) {
    if (user.email && emails.has(user.email)) {
      const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(user.id);
      if (delErr) throw delErr;
    }
  }
}

async function createUsers(): Promise<Map<string, Profile>> {
  const profiles = new Map<string, Profile>();
  const repo = AppDataSource.getRepository(Profile);

  for (const u of USERS) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: u.email,
      password: env.SEED_PASSWORD,
      email_confirm: true,
      user_metadata: { name: u.name },
    });
    if (error || !data.user) throw error ?? new Error(`Could not create ${u.email}`);

    // The profile row is created by the `on_auth_user_created` trigger.
    await repo.update({ id: data.user.id }, { role: u.role, weeklyTargetHours: 40 });
    profiles.set(u.email, await repo.findOneByOrFail({ id: data.user.id }));
  }
  return profiles;
}

async function seedBreakRules() {
  const repo = AppDataSource.getRepository(BreakRule);
  await repo.clear();
  await repo.save([
    { minWorkMinutes: 6 * 60, requiredBreakMinutes: 30 },
    { minWorkMinutes: 9 * 60, requiredBreakMinutes: 45 },
  ]);
}

async function seedSchedule(profiles: Map<string, Profile>) {
  const admin = profiles.get('admin@demo.com')!;
  const today = todayInAppTz();
  const now = new Date();
  const stats = { shifts: 0, entries: 0, late: 0, overtime: 0, missedBreak: 0, corrected: 0, openNow: 0, unscheduled: 0 };

  await AppDataSource.transaction(async (tx) => {
    for (const u of USERS) {
      if (u.role !== 'employee') continue;
      const profile = profiles.get(u.email)!;

      for (let offset = -PAST_DAYS; offset <= FUTURE_DAYS; offset++) {
        const day = addDays(today, offset);
        // The demo accounts always get a shift today, so the demo works on a weekend too.
        const demoToday = offset === 0 && (u.email === DEMO_EMPLOYEE || u.email === BREAK_DEMO_EMPLOYEE);
        if (!isWorkday(day) && !demoToday) continue;

        const plannedStart = localTime(day, u.shift[0]);
        const plannedEnd = localTime(day, u.shift[1]);
        const shift = await tx.save(
          tx.create(Shift, { userId: profile.id, plannedStart, plannedEnd, location: u.location }),
        );
        stats.shifts++;

        if (offset > 0) continue; // future: plan only
        if (offset === 0 && u.email === BREAK_DEMO_EMPLOYEE) {
          const clockIn = new Date(now.getTime() - minutes(BREAK_DEMO_WORKED_MINUTES));
          await tx.save(tx.create(TimeEntry, { userId: profile.id, shiftId: shift.id, clockIn }));
          stats.entries++;
          stats.openNow++;
          continue;
        }
        if (offset === 0 && (u.email === DEMO_EMPLOYEE || now < plannedStart)) continue;
        if (offset < 0 && rand() < 0.05) continue; // occasional absence

        // ── Clock-in: usually on time, sometimes late ──
        const late = rand() < 0.18;
        let clockIn = new Date(plannedStart.getTime() + minutes(late ? between(12, 40) : between(-10, 4)));
        if (late) stats.late++;

        if (offset === 0) {
          // Today: still clocked in (feeds the "clocked in now" board).
          if (clockIn > now) clockIn = new Date(now.getTime() - minutes(5));
          const entry = await tx.save(tx.create(TimeEntry, { userId: profile.id, shiftId: shift.id, clockIn }));
          const breakStart = new Date(clockIn.getTime() + minutes(4 * 60));
          if (breakStart < now) {
            const breakEnd = new Date(breakStart.getTime() + minutes(30));
            await tx.save(tx.create(Break, { timeEntryId: entry.id, startAt: breakStart, endAt: breakEnd < now ? breakEnd : null }));
          }
          stats.entries++;
          stats.openNow++;
          continue;
        }

        // ── Clock-out: sometimes overtime ──
        const overtime = rand() < 0.2;
        const clockOut = new Date(plannedEnd.getTime() + minutes(overtime ? between(45, 120) : between(-5, 10)));
        if (overtime) stats.overtime++;

        // ── Status: older week approved, some corrections, recent pending ──
        let status: EntryStatus = offset < -7 ? 'approved' : 'pending';
        let correction: Pick<TimeEntry, 'correctedBy' | 'correctionNote'> = { correctedBy: null, correctionNote: null };
        if (rand() < 0.08) {
          status = 'corrected';
          correction = { correctedBy: admin.id, correctionNote: 'Forgot to clock out — adjusted to manager-confirmed end time.' };
          stats.corrected++;
        }

        // The demo employee's history is fully approved, so the entry recorded live can be approved on camera.
        if (u.email === DEMO_EMPLOYEE) status = 'approved';

        const entry = await tx.save(
          tx.create(TimeEntry, { userId: profile.id, shiftId: shift.id, clockIn, clockOut, status, ...correction }),
        );
        stats.entries++;

        // ── Breaks: normally 30–45 min around mid-shift; sometimes too short ──
        const missedBreak = rand() < 0.1;
        const breakStart = new Date(clockIn.getTime() + minutes(between(210, 270)));
        const breakLength = missedBreak ? between(0, 15) : between(30, 45);
        if (missedBreak) stats.missedBreak++;
        if (breakLength > 0) {
          await tx.save(
            tx.create(Break, {
              timeEntryId: entry.id,
              startAt: breakStart,
              endAt: new Date(breakStart.getTime() + minutes(breakLength)),
            }),
          );
        }
      }
    }

    // ── Unscheduled work: weekend days nobody planned a shift for ──
    const weekendDays = Array.from({ length: PAST_DAYS }, (_, i) => addDays(today, -(i + 1))).filter((d) => !isWorkday(d));
    const extraWork: Array<[email: string, day: string | undefined, start: string, end: string]> = [
      ['youssef@demo.com', weekendDays.find((d) => dayOfWeek(d) === 6), '10:00', '19:30'], // overtime
      ['mariam@demo.com', weekendDays.find((d) => dayOfWeek(d) === 5), '10:00', '14:00'], // short
    ];
    for (const [email, day, start, end] of extraWork) {
      if (!day) continue;
      const clockIn = localTime(day, start);
      const entry = await tx.save(
        tx.create(TimeEntry, { userId: profiles.get(email)!.id, shiftId: null, clockIn, clockOut: localTime(day, end) }),
      );
      const breakStart = new Date(clockIn.getTime() + minutes(180));
      await tx.save(tx.create(Break, { timeEntryId: entry.id, startAt: breakStart, endAt: new Date(breakStart.getTime() + minutes(30)) }));
      stats.entries++;
      stats.unscheduled++;
    }
  });

  return stats;
}

async function main() {
  await AppDataSource.initialize();
  console.log('Resetting demo users…');
  await resetDemoUsers();
  console.log('Creating users…');
  const profiles = await createUsers();
  await seedBreakRules();
  console.log('Creating shifts and time entries…');
  const stats = await seedSchedule(profiles);
  await AppDataSource.destroy();

  console.log('\nSeed complete:', stats);
  console.log(`\nLogins (password: ${env.SEED_PASSWORD})`);
  for (const u of USERS) console.log(`  ${u.role.padEnd(8)} ${u.email}`);
  console.log(`\n${BREAK_DEMO_EMPLOYEE} is clocked in with no break, past the 6 h break rule.`);
}

main().catch(async (err) => {
  console.error(err);
  if (AppDataSource.isInitialized) await AppDataSource.destroy();
  process.exit(1);
});
