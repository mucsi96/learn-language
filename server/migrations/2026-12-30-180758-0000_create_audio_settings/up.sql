-- What the learner chose about the cards' audio, by the name of the choice (key).
-- front-disabled is 1 when the Hungarian texts on the front of cards need no
-- audio and 0 when they do; without a row it was never changed and they do.
CREATE TABLE IF NOT EXISTS audio_settings (
    key character varying(255) NOT NULL,
    value integer NOT NULL,
    CONSTRAINT audio_settings_pkey PRIMARY KEY (key)
);
