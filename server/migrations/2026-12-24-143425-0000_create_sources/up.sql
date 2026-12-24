-- The learner's learning sources. The foreign keys to source groups and
-- learning partners are added by the migrations that create those tables.
CREATE TABLE IF NOT EXISTS sources (
    id character varying(255) NOT NULL,
    bookmarked_page integer,
    start_page integer,
    name character varying(255),
    language_level character varying(255),
    format_type character varying(255),
    source_type character varying(255),
    bookmarked_document_id integer,
    card_limit integer,
    new_card_limit integer,
    learning_partner_id integer,
    card_types character varying(255) NOT NULL,
    typing_practice boolean DEFAULT false NOT NULL,
    ai_language character varying(32) DEFAULT 'HUNGARIAN'::character varying NOT NULL,
    group_id character varying(255),
    collection_path text,
    new_card_introduction character varying(32) DEFAULT 'DIRECT'::character varying NOT NULL,
    CONSTRAINT sources_pkey PRIMARY KEY (id)
);
