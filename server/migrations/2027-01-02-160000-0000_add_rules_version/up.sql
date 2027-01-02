-- The version of the rules by which the words of a story were picked. Those picked before
-- it was remembered follow the first version.
ALTER TABLE content_items ADD COLUMN IF NOT EXISTS rules_version integer DEFAULT 1 NOT NULL;
