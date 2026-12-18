import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { env } from './config/env';
import { Break, BreakRule, Profile, Shift, TimeEntry, TimeEntryMetrics } from './entities';
import { Init1765900000000 } from './migrations/1765900000000-Init';
import { ShiftRules1765900100000 } from './migrations/1765900100000-ShiftRules';
import { EntryMetricsView1765900200000 } from './migrations/1765900200000-EntryMetricsView';
import { RealtimeTables1765900300000 } from './migrations/1765900300000-RealtimeTables';

/**
 * Single DataSource used by the API, the seed script and the migration runner.
 * Schema is owned by migrations only — `synchronize` stays off.
 */
export const AppDataSource = new DataSource({
  type: 'postgres',
  url: env.DATABASE_URL,
  ssl: env.DATABASE_SSL ? { rejectUnauthorized: false } : false,
  entities: [Profile, Shift, TimeEntry, Break, BreakRule, TimeEntryMetrics],
  migrations: [Init1765900000000, ShiftRules1765900100000, EntryMetricsView1765900200000, RealtimeTables1765900300000],
  migrationsTableName: 'typeorm_migrations',
  synchronize: false,
  logging: ['error'],
});
