import type { DataSource } from 'typeorm';
import { Profile, Shift } from '../../entities';
import { addDays, formatLocalDay, formatLocalTime, localDayBounds, todayInAppTz, weekDays } from '../../lib/dates';
import { badRequest, conflict, notFound, SHIFT_OVERLAP_MESSAGE } from '../../lib/errors';
import type { CreateShiftBody, MyShiftsQuery, ShiftDto, UpdateShiftBody } from './schemas';

const DEFAULT_UPCOMING_DAYS = 14;

function describeShift(s: Shift): string {
  const where = s.location ? ` at ${s.location}` : '';
  return `${formatLocalDay(s.plannedStart)}, ${formatLocalTime(s.plannedStart)}–${formatLocalTime(s.plannedEnd)}${where}`;
}

export type ShiftWithUser = Shift & { user: Profile };

/** The one Shift → DTO mapper (time entries reuse it). Requires the `user` relation. */
export function shiftToDto(s: ShiftWithUser): ShiftDto {
  return {
    id: s.id,
    userId: s.userId,
    userName: s.user.name,
    plannedStart: s.plannedStart,
    plannedEnd: s.plannedEnd,
    location: s.location,
    cancelledAt: s.cancelledAt,
  };
}

export class ShiftService {
  constructor(private readonly db: DataSource) {}

  private get repo() {
    return this.db.getRepository(Shift);
  }

  /** Shifts starting on local days `from`..`to` (inclusive). */
  private rangeQuery(from: string, to: string) {
    const { start, end } = localDayBounds(from, to);
    return this.repo
      .createQueryBuilder('s')
      .innerJoinAndSelect('s.user', 'u')
      .where('s.planned_start >= :start and s.planned_start < :end', { start, end })
      .orderBy('s.planned_start', 'ASC');
  }

  async listMine(userId: string, q: MyShiftsQuery): Promise<ShiftDto[]> {
    const from = q.from ?? todayInAppTz();
    const to = q.to ?? addDays(from, DEFAULT_UPCOMING_DAYS);
    const query = this.rangeQuery(from, to).andWhere('s.user_id = :userId', { userId });
    if (!q.includeCancelled) query.andWhere('s.cancelled_at is null');
    return (await query.getMany()).map((s) => shiftToDto(s as ShiftWithUser));
  }

  async listAll(q: { userId?: string; week?: string }): Promise<{ from: string; to: string; shifts: ShiftDto[] }> {
    const { from, to } = weekDays(q.week ?? todayInAppTz());
    const query = this.rangeQuery(from, to);
    if (q.userId) query.andWhere('s.user_id = :userId', { userId: q.userId });
    return { from, to, shifts: (await query.getMany()).map((s) => shiftToDto(s as ShiftWithUser)) };
  }

  async create(body: CreateShiftBody): Promise<ShiftDto> {
    const user = await this.db.getRepository(Profile).findOneBy({ id: body.userId });
    if (!user) throw badRequest('Unknown employee');

    const shift = this.repo.create({
      userId: body.userId,
      plannedStart: body.plannedStart,
      plannedEnd: body.plannedEnd,
      location: body.location ?? null,
    });
    return shiftToDto(Object.assign(await this.save(shift), { user }));
  }

  async update(id: string, body: UpdateShiftBody): Promise<ShiftDto> {
    const shift = await this.repo.findOne({ where: { id }, relations: { user: true } });
    if (!shift) throw notFound('Shift not found');

    if (body.plannedStart) shift.plannedStart = body.plannedStart;
    if (body.plannedEnd) shift.plannedEnd = body.plannedEnd;
    if (body.location !== undefined) shift.location = body.location ?? null;
    if (body.cancelled !== undefined) shift.cancelledAt = body.cancelled ? (shift.cancelledAt ?? new Date()) : null;

    return shiftToDto((await this.save(shift)) as ShiftWithUser);
  }

  /**
   * Validity is enforced by DB constraints (checks run before the overlap
   * exclusion, so a too-long shift reports 400 even when it also overlaps).
   * Only the overlap error is enriched here, with the shift it clashes with.
   */
  private async save(shift: Shift): Promise<Shift> {
    try {
      return await this.repo.save(shift);
    } catch (err) {
      if ((err as { constraint?: string }).constraint !== 'shifts_no_overlap') throw err;
      const clash = await this.repo
        .createQueryBuilder('s')
        .where('s.user_id = :userId and s.cancelled_at is null', { userId: shift.userId })
        .andWhere('s.planned_start < :end and s.planned_end > :start', { start: shift.plannedStart, end: shift.plannedEnd })
        .andWhere(shift.id ? 's.id <> :id' : 'true', { id: shift.id })
        .orderBy('s.planned_start', 'ASC')
        .getOne();
      throw conflict(clash ? `${SHIFT_OVERLAP_MESSAGE}: ${describeShift(clash)}` : SHIFT_OVERLAP_MESSAGE);
    }
  }
}
