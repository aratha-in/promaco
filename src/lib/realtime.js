import { createRealtime, rawSql } from '@neon/realtime/server';

const globalForRealtime = globalThis;

function getDatabaseName() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }
  const dbName = new URL(url).pathname.replace(/^\/+/, '');
  return dbName || 'neondb';
}

export function getRealtime() {
  if (!globalForRealtime.__promaconRealtime) {
    const secret = process.env.NEON_REALTIME_SECRET;
    const url = process.env.NEON_REALTIME_URL;
    if (!secret || !url) {
      throw new Error('NEON_REALTIME_SECRET or NEON_REALTIME_URL is not configured.');
    }
    globalForRealtime.__promaconRealtime = createRealtime({
      secret,
      url,
      db: getDatabaseName(),
    });
  }
  return globalForRealtime.__promaconRealtime;
}

export { rawSql };
