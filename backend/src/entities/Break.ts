import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { TimeEntry } from './TimeEntry';

@Entity({ name: 'breaks' })
export class Break {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'time_entry_id' })
  timeEntryId: string;

  @ManyToOne(() => TimeEntry, (e) => e.breaks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'time_entry_id' })
  timeEntry?: TimeEntry;

  @Column('timestamptz', { name: 'start_at' })
  startAt: Date;

  @Column('timestamptz', { name: 'end_at', nullable: true })
  endAt: Date | null;
}
