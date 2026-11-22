import 'dotenv/config';

const required = (name: string, fallback?: string): string => {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing env var ${name}`);
  return v;
};

export const config = {
  port: Number(process.env.PORT ?? 8080),
  databaseUrl: required('DATABASE_URL', 'postgres://postgres:postgres@localhost:5432/scard'),
  sessionSecret: required('SESSION_SECRET', 'dev-only-secret'),
  clientUrl: required('CLIENT_URL', 'http://localhost:5173'),
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL ?? 'http://localhost:8080/api/auth/google/callback',
  },
  githubToken: process.env.GITHUB_TOKEN ?? '',
  isProd: process.env.NODE_ENV === 'production',
};
