import { DataSource, EntityManager, IsNull, LessThan, Not, SelectQueryBuilder } from 'typeorm';
import { Break, BreakRule, Profile, Shift, TimeEntry, TimeEntryMetrics } from '../../entities';
import { formatLocalDay, formatLocalTime, localDayBounds, todayInAppTz } from '../../lib/dates';
import { query, queryOne } from '../../lib/db';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { pageMeta } from '../../lib/schemas';
import { checkBreakRules, type BreakCheck } from '../../lib/time';
import { shiftToDto, type ShiftWithUser } from '../shifts/service';
import type { AllEntriesQuery, BreakDto, CorrectEntryBody, CurrentStateDto, MyEntriesQuery, TimeEntryDto } from './schemas';

/** An entry with everything `entryQuery()` joins. */
type LoadedEntry = TimeEntry & { user: Profile; breaks: Break[]; shift: Shift | null; metrics: TimeEntryMetrics };

const BREAK_COLUMNS = `id, start_at as "startAt", end_at as "endAt"`;

function breakToDto(b: Pick<Break, 'id' | 'startAt' | 'endAt'>): BreakDto {
  return { id: b.id, startAt: b.startAt, endAt: b.endAt };
}

function entryToDto(e: LoadedEntry, approvalBlocked: boolean): TimeEntryDto {
  const m = e.metrics;
  return {
    id: e.id,
    userId: e.userId,
    userName: e.user.name,
    shift: e.shift ? shiftToDto({ ...e.shift, user: e.user } as ShiftWithUser) : null,
    clockIn: e.clockIn,
    clockOut: e.clockOut,
    status: e.status,
    correctedBy: e.correctedBy,
    correctionNote: e.correctionNote,
    breaks: [...e.breaks].sort((a, b) => a.startAt.getTime() - b.startAt.getTime()).map(breakToDto),
    unscheduled: m.unscheduled,
    approvalBlocked,
    metrics: {
      grossMinutes: m.grossMinutes,
      breakMinutes: m.breakMinutes,
      workedMinutes: m.workedMinutes,
      plannedMinutes: m.plannedMinutes,
      overtimeMinutes: m.overtimeMinutes,
      lateMinutes: m.lateMinutes,
    },
  };
}

export class TimeEntryService {
  constructor(private readonly db: DataSource) {}

  // ── Employee: time clock ───────────────────────────────────────────────

  async current(userId: string): Promise<CurrentStateDto> {
    const [entry, todayShift, breakRules] = await Promise.all([
      this.entryQuery().where('e.user_id = :userId and e.clock_out is null', { userId }).getOne(),
      this.findTodayShift(this.db.manager, userId, { withUser: true }),
      this.breakRules(),
    ]);

    const [dto = null] = entry ? await this.toDtos([entry as LoadedEntry]) : [];
    return {
      serverTime: new Date(),
      entry: dto,
      runningBreak: dto?.breaks.find((b) => b.endAt === null) ?? null,
      todayShift: todayShift && shiftToDto(todayShift as ShiftWithUser),
      breakRules,
      breakCheck: dto ? checkBreakRules(dto.metrics.workedMinutes, dto.metrics.breakMinutes, breakRules) : null,
    };
  }

  async clockIn(userId: string): Promise<TimeEntryDto> {
    // A concurrent double tap is stopped by `time_entries_one_open_per_user` (→ 409).
    const id = await this.db.transaction(async (tx) => {
      if (await tx.existsBy(TimeEntry, { userId, clockOut: IsNull() })) throw conflict('You are already clocked in');

      const shift = await this.findTodayShift(tx, userId);
      // Link the shift only once: a second clock-in on the same day is a separate entry.
      const shiftTaken = shift ? await tx.existsBy(TimeEntry, { shiftId: shift.id }) : false;

      const entry = await tx.save(
        tx.create(TimeEntry, { userId, shiftId: shift && !shiftTaken ? shift.id : null, clockIn: new Date() }),
      );
      return entry.id;
    });
    return this.getDto(id);
  }

  async clockOut(userId: string): Promise<{ entry: TimeEntryDto; breakCheck: BreakCheck }> {
    const id = await this.db.transaction(async (tx) => {
      // Row lock: a concurrent startBreak waits for this, then sees the entry closed.
      const open = await tx.findOne(TimeEntry, {
        select: { id: true },
        where: { userId, clockOut: IsNull() },
        lock: { mode: 'pessimistic_write' },
      });
      if (!open) throw conflict('You are not clocked in');

      const now = new Date();
      await tx.update(Break, { timeEntryId: open.id, endAt: IsNull() }, { endAt: now });
      await tx.update(TimeEntry, { id: open.id }, { clockOut: now });
      return open.id;
    });

    const entry = await this.getDto(id);
    const breakCheck = checkBreakRules(entry.metrics.workedMinutes, entry.metrics.breakMinutes, await this.breakRules());
    return { entry, breakCheck };
  }

  async startBreak(userId: string, entryId: string): Promise<BreakDto> {
    // Guarded insert: only into this user's still-open entry. FOR UPDATE waits on a concurrent clock-out.
    const created = await queryOne<BreakDto>(
      this.db,
      `insert into breaks (time_entry_id, start_at)
       select e.id, now() from time_entries e
        where e.id = $1 and e.user_id = $2 and e.clock_out is null
        for update
       returning ${BREAK_COLUMNS}`,
      [entryId, userId],
    );
    if (created) return created;

    const exists = await this.db.getRepository(TimeEntry).existsBy({ id: entryId, userId });
    throw exists ? conflict('This entry is already clocked out') : notFound('Time entry not found');
  }

  async endBreak(userId: string, breakId: string): Promise<BreakDto> {
    // Guarded update: only this user's break, only while it is still running.
    const { affected } = await this.db
      .createQueryBuilder()
      .update(Break)
      .set({ endAt: () => 'now()' })
      .where('id = :breakId and end_at is null', { breakId })
      .andWhere('time_entry_id in (select id from time_entries where user_id = :userId)', { userId })
      .execute();
    if (affected) return breakToDto(await this.db.getRepository(Break).findOneByOrFail({ id: breakId }));

    const exists = await this.db
      .getRepository(Break)
      .createQueryBuilder('b')
      .innerJoin('b.timeEntry', 'e')
      .where('b.id = :breakId and e.user_id = :userId', { breakId, userId })
      .getExists();
    throw exists ? conflict('This break has already ended') : notFound('Break not found');
  }

  // ── Lists ──────────────────────────────────────────────────────────────

  listMine(userId: string, q: MyEntriesQuery) {
    return this.paginate(this.listQuery(q).andWhere('e.user_id = :userId', { userId }), q.page, q.pageSize);
  }

  listAll(q: AllEntriesQuery) {
    const query = this.listQuery(q);
    if (q.scheduled) query.andWhere(`e.shift_id is ${q.scheduled === 'unscheduled' ? '' : 'not '}null`);
    if (q.userId) query.andWhere('e.user_id = :userId', { userId: q.userId });
    if (q.status) query.andWhere('e.status = :status', { status: q.status });
    return this.paginate(query, q.page, q.pageSize);
  }

  // ── Admin: corrections & approval ──────────────────────────────────────

  async correct(adminId: string, entryId: string, body: CorrectEntryBody): Promise<TimeEntryDto> {
    await this.db.transaction(async (tx) => {
      const entry = await tx.findOne(TimeEntry, { where: { id: entryId }, lock: { mode: 'pessimistic_write' } });
      if (!entry) throw notFound('Time entry not found');

      const clockIn = body.clockIn ?? entry.clockIn;
      const clockOut = body.clockOut ?? entry.clockOut;
      const now = new Date();
      if (clockIn > now || (clockOut && clockOut > now)) throw badRequest('Times cannot be in the future');

      // Every break must stay inside the corrected entry; a running break is closed at the new clock-out.
      const breaks = await tx.findBy(Break, { timeEntryId: entry.id });
      const outside = breaks.find(
        (b) => b.startAt < clockIn || (clockOut && (b.startAt >= clockOut || (b.endAt !== null && b.endAt > clockOut))),
      );
      if (outside) throw badRequest(`Break at ${formatLocalTime(outside.startAt)} is outside the corrected times`);
      if (clockOut) await tx.update(Break, { timeEntryId: entry.id, endAt: IsNull() }, { endAt: clockOut });

      // clockOut > clockIn is enforced by the `time_entries_valid_range` constraint (→ 400).
      await tx.update(
        TimeEntry,
        { id: entry.id },
        { clockIn, clockOut, status: 'corrected', correctedBy: adminId, correctionNote: body.note },
      );
    });
    return this.getDto(entryId);
  }

  async approve(entryId: string): Promise<TimeEntryDto> {
    await this.db.transaction(async (tx) => {
      const entry = await tx.findOne(TimeEntry, { where: { id: entryId }, relations: { user: true } });
      if (!entry) throw notFound('Time entry not found');
      if (!entry.clockOut) throw conflict('Cannot approve an entry that is still running');

      // Approvals go in order: the oldest unapproved finished entry of this employee first.
      const earlier = await tx.findOne(TimeEntry, {
        select: { id: true, clockIn: true },
        where: { userId: entry.userId, status: Not('approved'), clockOut: Not(IsNull()), clockIn: LessThan(entry.clockIn) },
        order: { clockIn: 'ASC' },
      });
      if (earlier) {
        throw conflict(`Approve ${entry.user?.name ?? 'this employee'}'s earlier entry from ${formatLocalDay(earlier.clockIn)} first`);
      }
      await tx.update(TimeEntry, { id: entry.id }, { status: 'approved' });
    });
    return this.getDto(entryId);
  }

  // ── Helpers ────────────────────────────────────────────────────────────

  /** Entry + user, breaks, shift and its metrics row from the view. */
  private entryQuery(m: EntityManager = this.db.manager): SelectQueryBuilder<TimeEntry> {
    return m
      .createQueryBuilder(TimeEntry, 'e')
      .innerJoinAndSelect('e.user', 'u')
      .leftJoinAndSelect('e.breaks', 'b')
      .leftJoinAndSelect('e.shift', 's')
      .innerJoinAndMapOne('e.metrics', TimeEntryMetrics, 'm', 'm.entry_id = e.id');
  }

  private async getDto(id: string): Promise<TimeEntryDto> {
    const entry = await this.entryQuery().where('e.id = :id', { id }).getOne();
    if (!entry) throw notFound('Time entry not found');
    const [dto] = await this.toDtos([entry as LoadedEntry]);
    return dto!;
  }

  /**
   * Entries are approved in order per employee: one is blocked while an earlier
   * finished entry of the same employee is still unapproved. One query per page.
   */
  private async toDtos(entries: LoadedEntry[]): Promise<TimeEntryDto[]> {
    if (entries.length === 0) return [];
    const blocked = await query<{ id: string }>(
      this.db,
      `select e.id from time_entries e
        where e.id = any($1::uuid[])
          and exists (select 1 from time_entries earlier
                       where earlier.user_id = e.user_id and earlier.clock_in < e.clock_in
                         and earlier.clock_out is not null and earlier.status <> 'approved')`,
      [entries.map((e) => e.id)],
    );
    const blockedIds = new Set(blocked.map((b) => b.id));
    return entries.map((e) => entryToDto(e, blockedIds.has(e.id)));
  }

  private async breakRules() {
    const rules = await this.db.getRepository(BreakRule).find({ order: { minWorkMinutes: 'ASC' } });
    return rules.map(({ minWorkMinutes, requiredBreakMinutes }) => ({ minWorkMinutes, requiredBreakMinutes }));
  }

  /** The non-cancelled shift planned for today (app timezone), closest to now. */
  private findTodayShift(m: EntityManager, userId: string, opts: { withUser?: boolean } = {}): Promise<Shift | null> {
    const { start, end } = localDayBounds(todayInAppTz());
    const query = m
      .createQueryBuilder(Shift, 's')
      .where('s.user_id = :userId', { userId })
      .andWhere('s.cancelled_at is null')
      .andWhere('s.planned_start >= :start and s.planned_start < :end', { start, end })
      .orderBy('abs(extract(epoch from (s.planned_start - now())))', 'ASC');
    if (opts.withUser) query.innerJoinAndSelect('s.user', 'u');
    return query.getOne();
  }

  private listQuery(q: { from?: string; to?: string }): SelectQueryBuilder<TimeEntry> {
    const query = this.entryQuery().orderBy('e.clock_in', 'DESC');
    if (q.from) query.andWhere('e.clock_in >= :start', { start: localDayBounds(q.from).start });
    if (q.to) query.andWhere('e.clock_in < :end', { end: localDayBounds(q.to).end });
    return query;
  }

  private async paginate(query: SelectQueryBuilder<TimeEntry>, page: number, pageSize: number) {
    // skip/take (not offset/limit) so pagination counts entries, not joined break rows.
    const [rows, total] = await query
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { items: await this.toDtos(rows as LoadedEntry[]), ...pageMeta(page, pageSize, total) };
  }
}
