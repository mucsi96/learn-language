-- The learner's named groups of related sources. A source may be in one;
-- deleting a group leaves its sources without one.
CREATE TABLE IF NOT EXISTS source_groups (
    id character varying(255) NOT NULL,
    name character varying(255) NOT NULL,
    CONSTRAINT source_groups_name_unique UNIQUE (name),
    CONSTRAINT source_groups_pkey PRIMARY KEY (id)
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sources_group_fkey') THEN
        ALTER TABLE sources ADD CONSTRAINT sources_group_fkey
            FOREIGN KEY (group_id) REFERENCES source_groups(id) ON DELETE SET NULL;
    END IF;
END $$;
