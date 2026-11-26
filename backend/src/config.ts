import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// The Neon CLI (`neon env pull` / `neon deploy`) writes the branch's DATABASE_URL and
// DATABASE_URL_UNPOOLED to .env.local in the project root. It wins over backend/.env, except when
// DATABASE_URL is already set in the environment (hosting) and in tests, which must never touch Neon.
// To go back to a local database, rename .env.local.
const testing = !!process.env.NODE_TEST_CONTEXT || process.env.NODE_ENV === 'test';
if (!process.env.DATABASE_URL && !testing) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
}
dotenv.config({ quiet: true }); // backend/.env: everything else; never overrides what is already set

const DEV_DEFAULTS = {
  DATABASE_URL: 'postgres://postgres:postgres@localhost:5432/devdeck',
  SESSION_SECRET: 'dev-only-secret',
  CLIENT_URL: 'http://localhost:5173',
  GOOGLE_CALLBACK_URL: 'http://localhost:8080/api/auth/google/callback',
} as const;

/**
 * In production every setting must be given explicitly: falling back to a development default
 * (above all the public SESSION_SECRET, which would let anyone forge a login) must stop the server.
 * Returns the problems found; an empty list means the environment is fine.
 */
export function productionConfigProblems(env: NodeJS.ProcessEnv): string[] {
  const problems: string[] = [];
  for (const name of Object.keys(DEV_DEFAULTS) as (keyof typeof DEV_DEFAULTS)[]) {
    const v = env[name];
    if (!v) problems.push(`${name} is not set`);
    else if (v === DEV_DEFAULTS[name]) problems.push(`${name} is still the development default`);
  }
  const secret = env.SESSION_SECRET ?? '';
  if (secret && (secret.length < 32 || secret === 'change-me')) problems.push('SESSION_SECRET must be a random string of at least 32 characters');
  for (const name of ['CLIENT_URL', 'GOOGLE_CALLBACK_URL'] as const) {
    if (env[name] && !env[name]!.startsWith('https://')) problems.push(`${name} must start with https://`);
  }
  return problems;
}

/**
 * Render tells each service its own https address. Use it for the two URL settings unless they are given
 * explicitly (a custom domain, say), so the first deploy works before the address is known.
 */
export function withHostDefaults(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const host = env.RENDER_EXTERNAL_URL?.replace(/\/+$/, '');
  if (!host) return env;
  return { ...env, CLIENT_URL: env.CLIENT_URL || host, GOOGLE_CALLBACK_URL: env.GOOGLE_CALLBACK_URL || `${host}/api/auth/google/callback` };
}
Object.assign(process.env, withHostDefaults(process.env));

const isProd = process.env.NODE_ENV === 'production';
if (isProd) {
  const problems = productionConfigProblems(process.env);
  if (problems.length) throw new Error(`Refusing to start in production:\n - ${problems.join('\n - ')}`);
}

const env = (name: keyof typeof DEV_DEFAULTS) => process.env[name] || DEV_DEFAULTS[name];

export const config = {
  port: Number(process.env.PORT ?? 8080),
  databaseUrl: env('DATABASE_URL'),
  // Direct (non-pooled) connection for schema migrations; the same database as above when there is no pooler.
  databaseUrlUnpooled: process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL'),
  sessionSecret: env('SESSION_SECRET'),
  clientUrl: env('CLIENT_URL').replace(/\/+$/, ''),
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    callbackUrl: env('GOOGLE_CALLBACK_URL'),
  },
  githubToken: process.env.GITHUB_TOKEN ?? '',
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  // From Google's model list at the time of writing; override with GEMINI_MODEL if it is retired.
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  anthropicModel: process.env.ANTHROPIC_MODEL ?? 'claude-haiku-5-5',
  // Paid AI calls (resume reading) allowed per user per day.
  aiDailyLimit: Number(process.env.AI_DAILY_LIMIT ?? 10),
  // Where the built frontend lives; served by Express in production.
  frontendDist: process.env.FRONTEND_DIST ?? '',
  isProd,
};
