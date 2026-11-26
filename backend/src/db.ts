import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

// Hosted databases close idle connections. Without this listener that error crashes the process;
// the pool drops the broken client and opens a fresh one on the next query.
pool.on('error', (err) => console.error('postgres idle client error:', err.message));

export const query = <T extends pg.QueryResultRow = any>(text: string, params?: unknown[]) =>
  pool.query<T>(text, params);
