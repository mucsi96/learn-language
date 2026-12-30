-- How much AI work the learner allows, by the name of the limit (key), such as
-- image-per-minute. 0 is no limit; a limit without a row was never set.
CREATE TABLE IF NOT EXISTS rate_limit_settings (
    key character varying(255) NOT NULL,
    value integer NOT NULL,
    CONSTRAINT rate_limit_settings_pkey PRIMARY KEY (key)
);
