ALTER TABLE profile
  ADD COLUMN status    TEXT,
  ADD COLUMN status_at TIMESTAMPTZ,
  ADD COLUMN skills    JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Education, work experience and writing share one shape.
CREATE TABLE portfolio_item (
  id         BIGSERIAL PRIMARY KEY,
  profile_id BIGINT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('education','experience','writing')),
  title      TEXT NOT NULL,
  org        TEXT,
  location   TEXT,
  dates      TEXT,
  details    JSONB NOT NULL DEFAULT '[]'::jsonb,
  url        TEXT,
  position   INT NOT NULL DEFAULT 0
);
CREATE INDEX idx_portfolio_item ON portfolio_item(profile_id, kind, position);
