-- The models a product starts with, and which of them are primary. One that
-- already remembers choices, even only disabled ones, keeps exactly those.
--
-- The primary models were added here in place, not in a migration of their own:
-- only a product that is newly set up runs this one. A later migration could
-- not tell its untouched starting choices from the same ones kept by a learner.
INSERT INTO chat_model_settings (model_name, operation_type, is_primary)
SELECT model_name, operation_type, is_primary
FROM (VALUES
    ('claude-opus-4-8', 'CARD_GENERATION', true),
    ('gpt-5.5', 'CARD_GENERATION', false),
    ('claude-haiku-4-5', 'ANSWER_CHECK', true)
) AS starting_choice (model_name, operation_type, is_primary)
WHERE NOT EXISTS (SELECT 1 FROM chat_model_settings);
