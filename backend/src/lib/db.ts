import type { DataSource, EntityManager } from 'typeorm';

/**
 * Typed raw query. Alias SQL columns in camelCase (`as "userName"`) so rows
 * come back in DTO shape without a mapping layer.
 */
export function query<T>(db: DataSource | EntityManager, sql: string, params: unknown[] = []): Promise<T[]> {
  // SELECT / INSERT … RETURNING only. (TypeORM returns UPDATE/DELETE results in
  // another shape — use the query builder or repository for those.)
  return db.query(sql, params) as Promise<T[]>;
}

/** First row or null. */
export async function queryOne<T>(db: DataSource | EntityManager, sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(db, sql, params);
  return rows[0] ?? null;
}
