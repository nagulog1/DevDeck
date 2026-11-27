-- Resume downloads are opt-in: an uploaded PDF often holds a phone number and address.
ALTER TABLE profile ADD COLUMN resume_public BOOLEAN NOT NULL DEFAULT false;

-- When background sync last tried a profile, so failing profiles don't block the rest of the queue.
ALTER TABLE profile ADD COLUMN sync_attempted_at TIMESTAMPTZ;

-- Paid AI calls per user per day.
CREATE TABLE ai_usage (
  user_id BIGINT NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  day     DATE NOT NULL DEFAULT current_date,
  calls   INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
