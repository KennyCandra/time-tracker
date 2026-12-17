import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** "After `minWorkMinutes` of work, at least `requiredBreakMinutes` of break is required." */
@Entity({ name: 'break_rules' })
export class BreakRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('int', { name: 'min_work_minutes' })
  minWorkMinutes: number;

  @Column('int', { name: 'required_break_minutes' })
  requiredBreakMinutes: number;
}
