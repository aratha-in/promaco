import { Pool } from 'pg';

const globalForPg = globalThis;

/**
 * Optional direct Postgres pool (for server-side SQL / migrations if DATABASE_URL is set).
 * Standard app routes use the Supabase SSR/Data API client in @/lib/supabase/server.
 */
export function getPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }

  if (!globalForPg.__promaconPgPool) {
    const isSupabase =
      connectionString.includes('supabase.co') ||
      connectionString.includes('supabase.com');

    globalForPg.__promaconPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    });
  }

  return globalForPg.__promaconPgPool;
}

export async function query(sql, params = []) {
  const res = await getPool().query(sql, params);
  return res.rows;
}
