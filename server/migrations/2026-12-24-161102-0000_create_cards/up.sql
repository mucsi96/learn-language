-- The learner's flashcards with their review schedules. The foreign keys
-- from review logs and study sessions are added by the migrations that
-- create those tables.
CREATE TABLE IF NOT EXISTS cards (
    id character varying(255) NOT NULL,
    source_id character varying(255) NOT NULL,
    source_page_number integer NOT NULL,
    data jsonb NOT NULL,
    readiness character varying(255) NOT NULL,
    due timestamp(6) without time zone NOT NULL,
    stability real NOT NULL,
    difficulty real NOT NULL,
    elapsed_days real NOT NULL,
    scheduled_days real NOT NULL,
    learning_steps integer NOT NULL,
    reps integer NOT NULL,
    lapses integer NOT NULL,
    state character varying(255) NOT NULL,
    last_review timestamp(6) without time zone,
    flagged boolean DEFAULT false NOT NULL,
    type character varying(255) NOT NULL,
    CONSTRAINT cards_pkey PRIMARY KEY (id),
    CONSTRAINT card_source_id_fkey FOREIGN KEY (source_id) REFERENCES sources(id)
);
CREATE INDEX IF NOT EXISTS cards_last_review_idx ON cards USING btree (last_review);
CREATE INDEX IF NOT EXISTS idx_cards_readiness_due ON cards USING btree (readiness, due);
CREATE INDEX IF NOT EXISTS idx_cards_source_readiness ON cards USING btree (source_id, readiness);
