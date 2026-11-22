ALTER TABLE project ADD COLUMN features JSONB NOT NULL DEFAULT '[]'::jsonb;
