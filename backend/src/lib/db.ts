import type { DataSource, EntityManager } from 'typeorm';

export function query<T>(db: DataSource | EntityManager, sql: string, params: unknown[] = []): Promise<T[]> {
  return db.query(sql, params) as Promise<T[]>;
}

export async function queryOne<T>(db: DataSource | EntityManager, sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(db, sql, params);
  return rows[0] ?? null;
}
