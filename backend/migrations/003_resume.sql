CREATE TABLE resume (
  profile_id  BIGINT PRIMARY KEY REFERENCES profile(id) ON DELETE CASCADE,
  filename    TEXT NOT NULL,
  content     BYTEA NOT NULL,
  size_bytes  INT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
