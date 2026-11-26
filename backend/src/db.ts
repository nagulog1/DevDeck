import pg from 'pg';
import { config } from './config.js';

/**
 * Connection settings for a URL. Neon asks for channel binding, which pg only does when told to.
 * pg treats sslmode=require as verify-full today but will weaken it in v9, so ask for verify-full outright.
 */
export const connectionOptions = (url: string) => ({
  connectionString: url.replace(/([?&])sslmode=require(?=&|$)/, '$1sslmode=verify-full'),
  enableChannelBinding: /[?&]channel_binding=require/.test(url),
});

export const pool = new pg.Pool({
  ...connectionOptions(config.databaseUrl),
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

// Hosted databases close idle connections. Without this listener that error crashes the process;
// the pool drops the broken client and opens a fresh one on the next query.
pool.on('error', (err) => console.error('postgres idle client error:', err.message));

export const query = <T extends pg.QueryResultRow = any>(text: string, params?: unknown[]) =>
  pool.query<T>(text, params);
