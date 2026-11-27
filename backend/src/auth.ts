import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { config } from './config.js';
import { query } from './db.js';

export interface SessionUser { id: number; email: string; name: string; avatarUrl: string | null }

export function setupAuth() {
  passport.serializeUser((u: any, done) => done(null, u.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const { rows } = await query('SELECT id, email, name, avatar_url FROM app_user WHERE id=$1', [id]);
      const r = rows[0];
      done(null, r ? { id: r.id, email: r.email, name: r.name, avatarUrl: r.avatar_url } : false);
    } catch (e) { done(e); }
  });

  if (!config.google.clientId) {
    console.warn('GOOGLE_CLIENT_ID not set: Google login disabled');
    return;
  }
  passport.use(new GoogleStrategy(
    // state: a random value kept in the session and checked on the way back, so nobody can
    // complete a login they started and land a visitor in the attacker's account.
    { clientID: config.google.clientId, clientSecret: config.google.clientSecret, callbackURL: config.google.callbackUrl, state: true },
    async (_at, _rt, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error('Google account has no email'));
        const { rows } = await query(
          `INSERT INTO app_user (google_id, email, name, avatar_url) VALUES ($1,$2,$3,$4)
           ON CONFLICT (google_id) DO UPDATE SET
             name=CASE WHEN app_user.name_custom THEN app_user.name ELSE EXCLUDED.name END, avatar_url=EXCLUDED.avatar_url
           RETURNING id`,
          [profile.id, email, profile.displayName, profile.photos?.[0]?.value ?? null],
        );
        done(null, { id: rows[0].id });
      } catch (e) { done(e as Error); }
    },
  ));
}
