-- One-time codes for mobile app sign-in. After Google, the browser is sent back to the app with a code
-- (never a session token). The app trades it for a session token at POST /api/auth/mobile/token, proving
-- with its PKCE verifier that it is the same app that started the sign-in. Only a hash of the code is kept.
CREATE TABLE mobile_auth_code (
  code_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  code_challenge TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX mobile_auth_code_expires ON mobile_auth_code (expires_at);
