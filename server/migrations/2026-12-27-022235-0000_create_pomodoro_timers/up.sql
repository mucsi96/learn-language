-- Each learner's latest Pomodoro, by the subject of their sign-in: running
-- until ends_at (milliseconds since 1970, UTC), or paused with remaining_ms
-- left. The version grows with every change, so an outdated one is noticed.
CREATE TABLE IF NOT EXISTS pomodoro_timers (
    user_id character varying(255) NOT NULL,
    ends_at bigint,
    remaining_ms bigint,
    version bigint NOT NULL,
    CONSTRAINT pomodoro_timers_pkey PRIMARY KEY (user_id),
    CONSTRAINT pomodoro_has_state CHECK (((ends_at IS NOT NULL) OR (remaining_ms IS NOT NULL))),
    CONSTRAINT pomodoro_state CHECK ((((ends_at > 0) AND (remaining_ms IS NULL)) OR ((ends_at IS NULL) AND (remaining_ms > 0) AND (remaining_ms <= 1500000))))
);
