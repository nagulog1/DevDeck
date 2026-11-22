CREATE TABLE profile_view (
  id         BIGSERIAL PRIMARY KEY,
  profile_id BIGINT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  viewed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_profile_view ON profile_view(profile_id, viewed_at);

CREATE TABLE profile_image (
  profile_id BIGINT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('avatar','banner')),
  mime       TEXT NOT NULL,
  content    BYTEA NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, kind)
);
