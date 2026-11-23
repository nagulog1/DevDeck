-- Once someone edits their display name, Google sign-in must stop overwriting it.
ALTER TABLE app_user ADD COLUMN name_custom BOOLEAN NOT NULL DEFAULT false;
