-- The models a product starts with. One that already remembers choices, even
-- only disabled ones, keeps exactly those.
INSERT INTO chat_model_settings (model_name, operation_type)
SELECT model_name, operation_type
FROM (VALUES
    ('claude-opus-4-8', 'CARD_GENERATION'),
    ('gpt-5.5', 'CARD_GENERATION'),
    ('claude-haiku-4-5', 'ANSWER_CHECK')
) AS starting_choice (model_name, operation_type)
WHERE NOT EXISTS (SELECT 1 FROM chat_model_settings);
