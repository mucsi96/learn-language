-- The stories of audio collections. What makes a story the same one again is the folder of
-- its collection and its own folder's name, so it outlives the sources that list it.
CREATE TABLE IF NOT EXISTS content_items (
    id uuid NOT NULL,
    collection_path text NOT NULL,
    external_id text NOT NULL,
    descriptor jsonb NOT NULL,
    preparation jsonb,
    status text DEFAULT 'unprepared'::text NOT NULL,
    error text,
    lease_token uuid,
    lease_until timestamp with time zone,
    CONSTRAINT content_items_extension_id_external_id_key UNIQUE (collection_path, external_id),
    CONSTRAINT content_items_pkey PRIMARY KEY (id)
);
