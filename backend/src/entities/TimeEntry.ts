import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Profile } from './Profile';
import { Shift } from './Shift';
import { Break } from './Break';
import type { TimeEntryMetrics } from './TimeEntryMetrics';

export const ENTRY_STATUSES = ['pending', 'approved', 'corrected'] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];

@Entity({ name: 'time_entries' })
export class TimeEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'user_id' })
  userId: string;

  @ManyToOne(() => Profile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: Profile;

  @Column('uuid', { name: 'shift_id', nullable: true })
  shiftId: string | null;

  @ManyToOne(() => Shift, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'shift_id' })
  shift?: Shift | null;

  @Column('timestamptz', { name: 'clock_in' })
  clockIn: Date;

  @Column('timestamptz', { name: 'clock_out', nullable: true })
  clockOut: Date | null;

  @Column({ type: 'enum', enum: ENTRY_STATUSES, enumName: 'entry_status', default: 'pending' })
  status: EntryStatus;

  @Column('uuid', { name: 'corrected_by', nullable: true })
  correctedBy: string | null;

  @Column('text', { name: 'correction_note', nullable: true })
  correctionNote: string | null;

  @OneToMany(() => Break, (b) => b.timeEntry)
  breaks?: Break[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  /** Not a column: joined from the `time_entry_metrics` view. */
  metrics?: TimeEntryMetrics;
}
