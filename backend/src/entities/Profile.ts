import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

export const USER_ROLES = ['employee', 'manager', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Extends Supabase `auth.users` 1:1 — the row is created by a DB trigger on signup. */
@Entity({ name: 'profiles' })
export class Profile {
  @PrimaryColumn('uuid')
  id: string;

  @Column('text')
  name: string;

  @Column('text', { nullable: true })
  email: string | null;

  @Column({ type: 'enum', enum: USER_ROLES, enumName: 'user_role', default: 'employee' })
  role: UserRole;

  @Column('numeric', {
    name: 'weekly_target_hours',
    precision: 5,
    scale: 2,
    default: 40,
    transformer: { to: (v: number) => v, from: (v: string) => Number(v) },
  })
  weeklyTargetHours: number;

  @Column('text', { name: 'avatar_path', nullable: true })
  avatarPath: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
