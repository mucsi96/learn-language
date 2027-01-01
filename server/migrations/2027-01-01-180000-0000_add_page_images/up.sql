-- The picture of a page image. It is a row of its own with a page number, so page
-- images of the same file name don't share their pictures. A PDF has neither.
ALTER TABLE documents ADD COLUMN IF NOT EXISTS image_data bytea;
