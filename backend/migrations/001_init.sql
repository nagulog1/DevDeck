CREATE TABLE app_user (
  id          BIGSERIAL PRIMARY KEY,
  google_id   TEXT UNIQUE NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE profile (
  id               BIGSERIAL PRIMARY KEY,
  user_id          BIGINT NOT NULL UNIQUE REFERENCES app_user(id) ON DELETE CASCADE,
  username         TEXT NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_-]{3,30}$'),
  headline         TEXT,
  bio              TEXT,
  github_username  TEXT,
  leetcode_username TEXT,
  codeforces_handle TEXT,
  is_public        BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE platform_stat (
  id          BIGSERIAL PRIMARY KEY,
  profile_id  BIGINT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  platform    TEXT NOT NULL CHECK (platform IN ('github','leetcode','codeforces')),
  data        JSONB NOT NULL,
  synced_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (profile_id, platform)
);

CREATE TABLE project (
  id          BIGSERIAL PRIMARY KEY,
  profile_id  BIGINT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  url         TEXT,
  position    INT NOT NULL DEFAULT 0
);

CREATE TABLE badge (
  id          BIGSERIAL PRIMARY KEY,
  profile_id  BIGINT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  source      TEXT,
  awarded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_project_profile ON project(profile_id);
CREATE INDEX idx_badge_profile ON badge(profile_id);
