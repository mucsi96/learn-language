-- Pictures of vocabulary card examples. A card's examples refer to them by
-- identifier from its JSONB data, so there is no foreign key.
CREATE TABLE IF NOT EXISTS example_images (
    id uuid NOT NULL,
    content_type character varying(100) NOT NULL,
    data bytea NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT example_images_pkey PRIMARY KEY (id)
);
