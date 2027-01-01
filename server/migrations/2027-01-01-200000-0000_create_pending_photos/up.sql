-- Photos of grammar lessons that wait to become grammar cards: one for each learner
-- and source. An expired one counts no longer, also before it is deleted.
CREATE TABLE IF NOT EXISTS pending_photos (
    id uuid NOT NULL,
    user_id character varying(255) NOT NULL,
    source_id character varying(255) NOT NULL,
    image_data bytea NOT NULL,
    content_type character varying(100) NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    expires_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT pending_photos_user_source_unique UNIQUE (user_id, source_id),
    CONSTRAINT pending_photos_pkey PRIMARY KEY (id),
    CONSTRAINT pending_photo_source_fkey FOREIGN KEY (source_id) REFERENCES sources(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS pending_photos_expires_at_idx ON pending_photos USING btree (expires_at);
