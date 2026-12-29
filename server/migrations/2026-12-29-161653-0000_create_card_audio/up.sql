-- The audio of a card's texts, as WAV files. voice_id and model are the
-- provider's names, so they stay when the learner deletes the voice.
CREATE TABLE IF NOT EXISTS card_audio (
    id uuid NOT NULL,
    card_id character varying(255) NOT NULL,
    text text NOT NULL,
    language character varying(10) NOT NULL,
    voice_id character varying(255) NOT NULL,
    model character varying(255) NOT NULL,
    is_selected boolean DEFAULT false NOT NULL,
    data bytea NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT card_audio_pkey PRIMARY KEY (id),
    CONSTRAINT card_audio_card_fkey FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS card_audio_card_idx ON card_audio USING btree (card_id);
