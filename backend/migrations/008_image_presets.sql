-- Stock profile picture / banner a user picked instead of uploading one (a file name in backend/presets, without .webp).
-- An uploaded image in profile_image always wins; picking a preset deletes the upload and uploading clears the preset.
ALTER TABLE profile ADD COLUMN avatar_preset TEXT;
ALTER TABLE profile ADD COLUMN banner_preset TEXT;
