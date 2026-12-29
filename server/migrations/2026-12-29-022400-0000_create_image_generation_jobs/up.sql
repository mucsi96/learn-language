-- One row per picture asked for. The finished picture gets the job's id in
-- example_images; error is what the learner is told when there is none.
CREATE TABLE IF NOT EXISTS image_generation_jobs (
    id uuid NOT NULL,
    status character varying(20) NOT NULL,
    model character varying(255) NOT NULL,
    error text,
    created_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT image_generation_jobs_pkey PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS image_generation_jobs_created_at_idx ON image_generation_jobs USING btree (created_at);
