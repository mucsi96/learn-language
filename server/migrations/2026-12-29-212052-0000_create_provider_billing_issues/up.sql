-- Billing trouble at an AI provider, at most one row for each, kept until the
-- learner says it is resolved. Each billing refusal gives it a new occurrence_id.
CREATE TABLE IF NOT EXISTS provider_billing_issues (
    provider character varying(32) NOT NULL,
    occurrence_id uuid NOT NULL,
    first_detected_at timestamp with time zone NOT NULL,
    last_detected_at timestamp with time zone NOT NULL,
    CONSTRAINT provider_billing_issues_pkey PRIMARY KEY (provider)
);
