// @generated automatically by Diesel CLI.

pub mod learn_language {
    diesel::table! {
        learn_language.api_tokens (id) {
            id -> Int4,
            #[max_length = 255]
            name -> Varchar,
            #[max_length = 255]
            encrypted_token -> Varchar,
            created_at -> Timestamp,
            #[max_length = 255]
            scope -> Varchar,
        }
    }

    diesel::table! {
        learn_language.audio_settings (key) {
            #[max_length = 255]
            key -> Varchar,
            value -> Int4,
        }
    }

    diesel::table! {
        learn_language.card_audio (id) {
            id -> Uuid,
            #[max_length = 255]
            card_id -> Varchar,
            text -> Text,
            #[max_length = 10]
            language -> Varchar,
            #[max_length = 255]
            voice_id -> Varchar,
            #[max_length = 255]
            model -> Varchar,
            is_selected -> Bool,
            data -> Bytea,
            created_at -> Timestamp,
        }
    }

    diesel::table! {
        learn_language.cards (id) {
            #[max_length = 255]
            id -> Varchar,
            #[max_length = 255]
            source_id -> Varchar,
            source_page_number -> Int4,
            data -> Jsonb,
            #[max_length = 255]
            readiness -> Varchar,
            due -> Timestamp,
            stability -> Float4,
            difficulty -> Float4,
            elapsed_days -> Float4,
            scheduled_days -> Float4,
            learning_steps -> Int4,
            reps -> Int4,
            lapses -> Int4,
            #[max_length = 255]
            state -> Varchar,
            last_review -> Nullable<Timestamp>,
            flagged -> Bool,
            #[sql_name = "type"]
            #[max_length = 255]
            type_ -> Varchar,
        }
    }

    diesel::table! {
        learn_language.chat_model_settings (id) {
            id -> Int4,
            #[max_length = 255]
            model_name -> Varchar,
            #[max_length = 255]
            operation_type -> Varchar,
            is_enabled -> Bool,
            is_primary -> Bool,
        }
    }

    diesel::table! {
        learn_language.content_items (id) {
            id -> Uuid,
            collection_path -> Text,
            external_id -> Text,
            descriptor -> Jsonb,
            preparation -> Nullable<Jsonb>,
            status -> Text,
            error -> Nullable<Text>,
            lease_token -> Nullable<Uuid>,
            lease_until -> Nullable<Timestamptz>,
            rules_version -> Int4,
        }
    }

    diesel::table! {
        learn_language.document_files (file_name) {
            #[max_length = 255]
            file_name -> Varchar,
            data -> Bytea,
        }
    }

    diesel::table! {
        learn_language.documents (id) {
            id -> Int4,
            #[max_length = 255]
            source_id -> Varchar,
            #[max_length = 255]
            file_name -> Varchar,
            page_number -> Nullable<Int4>,
            image_data -> Nullable<Bytea>,
        }
    }

    diesel::table! {
        learn_language.example_images (id) {
            id -> Uuid,
            #[max_length = 100]
            content_type -> Varchar,
            data -> Bytea,
            created_at -> Timestamp,
        }
    }

    diesel::table! {
        learn_language.extraction_regions (id) {
            id -> Int4,
            #[max_length = 255]
            source_id -> Varchar,
            page_number -> Int4,
            x -> Float8,
            y -> Float8,
            width -> Float8,
            height -> Float8,
            document_id -> Nullable<Int4>,
        }
    }

    diesel::table! {
        learn_language.grammar_topics (id) {
            id -> Int4,
            #[max_length = 255]
            name -> Varchar,
        }
    }

    diesel::table! {
        learn_language.image_generation_jobs (id) {
            id -> Uuid,
            #[max_length = 20]
            status -> Varchar,
            #[max_length = 255]
            model -> Varchar,
            error -> Nullable<Text>,
            created_at -> Timestamp,
        }
    }

    diesel::table! {
        learn_language.image_model_settings (id) {
            id -> Int4,
            #[max_length = 255]
            model_name -> Varchar,
            image_count -> Int4,
        }
    }

    diesel::table! {
        learn_language.known_words (id) {
            id -> Int4,
            #[max_length = 255]
            word -> Varchar,
            #[max_length = 255]
            hungarian_translation -> Nullable<Varchar>,
        }
    }

    diesel::table! {
        learn_language.learning_partners (id) {
            id -> Int4,
            #[max_length = 255]
            name -> Varchar,
        }
    }

    diesel::table! {
        learn_language.model_usage_logs (id) {
            id -> Int4,
            #[max_length = 255]
            model_name -> Varchar,
            #[max_length = 50]
            model_type -> Varchar,
            #[max_length = 255]
            operation_type -> Varchar,
            #[max_length = 255]
            operation_id -> Nullable<Varchar>,
            input_tokens -> Nullable<Int8>,
            output_tokens -> Nullable<Int8>,
            input_characters -> Nullable<Int8>,
            image_count -> Nullable<Int4>,
            cost_usd -> Nullable<Numeric>,
            processing_time_ms -> Nullable<Int8>,
            response_content -> Nullable<Text>,
            rating -> Nullable<Int4>,
            created_at -> Timestamp,
        }
    }

    diesel::table! {
        learn_language.pending_photos (id) {
            id -> Uuid,
            #[max_length = 255]
            user_id -> Varchar,
            #[max_length = 255]
            source_id -> Varchar,
            image_data -> Bytea,
            #[max_length = 100]
            content_type -> Varchar,
            created_at -> Timestamp,
            expires_at -> Timestamp,
        }
    }

    diesel::table! {
        learn_language.pomodoro_timers (user_id) {
            #[max_length = 255]
            user_id -> Varchar,
            ends_at -> Nullable<Int8>,
            remaining_ms -> Nullable<Int8>,
            version -> Int8,
        }
    }

    diesel::table! {
        learn_language.provider_billing_issues (provider) {
            #[max_length = 32]
            provider -> Varchar,
            occurrence_id -> Uuid,
            first_detected_at -> Timestamptz,
            last_detected_at -> Timestamptz,
        }
    }

    diesel::table! {
        learn_language.rate_limit_settings (key) {
            #[max_length = 255]
            key -> Varchar,
            value -> Int4,
        }
    }

    diesel::table! {
        learn_language.review_logs (id) {
            id -> Int4,
            rating -> Int4,
            review_duration -> Nullable<Int8>,
            review -> Timestamp,
            #[max_length = 255]
            card_id -> Varchar,
            #[max_length = 255]
            state -> Varchar,
            due -> Timestamp,
            stability -> Float8,
            difficulty -> Float8,
            elapsed_days -> Float8,
            last_elapsed_days -> Nullable<Float8>,
            scheduled_days -> Float8,
            learning_steps -> Nullable<Int4>,
            learning_partner_id -> Nullable<Int4>,
        }
    }

    diesel::table! {
        learn_language.source_groups (id) {
            #[max_length = 255]
            id -> Varchar,
            #[max_length = 255]
            name -> Varchar,
        }
    }

    diesel::table! {
        learn_language.sources (id) {
            #[max_length = 255]
            id -> Varchar,
            bookmarked_page -> Nullable<Int4>,
            start_page -> Nullable<Int4>,
            #[max_length = 255]
            name -> Nullable<Varchar>,
            #[max_length = 255]
            language_level -> Nullable<Varchar>,
            #[max_length = 255]
            format_type -> Nullable<Varchar>,
            #[max_length = 255]
            source_type -> Nullable<Varchar>,
            bookmarked_document_id -> Nullable<Int4>,
            card_limit -> Nullable<Int4>,
            new_card_limit -> Nullable<Int4>,
            learning_partner_id -> Nullable<Int4>,
            #[max_length = 255]
            card_types -> Varchar,
            typing_practice -> Bool,
            #[max_length = 32]
            ai_language -> Varchar,
            #[max_length = 255]
            group_id -> Nullable<Varchar>,
            collection_path -> Nullable<Text>,
            #[max_length = 32]
            new_card_introduction -> Varchar,
        }
    }

    diesel::table! {
        learn_language.study_session_cards (id) {
            id -> Int4,
            #[max_length = 255]
            session_id -> Varchar,
            #[max_length = 255]
            card_id -> Varchar,
            position -> Int4,
            learning_partner_id -> Nullable<Int4>,
            version -> Nullable<Int4>,
            swap_applies -> Bool,
        }
    }

    diesel::table! {
        learn_language.study_sessions (id) {
            #[max_length = 255]
            id -> Varchar,
            #[max_length = 255]
            source_id -> Varchar,
            created_at -> Timestamp,
            #[max_length = 50]
            study_mode -> Varchar,
        }
    }

    diesel::table! {
        learn_language.voice_configurations (id) {
            id -> Int4,
            #[max_length = 255]
            voice_id -> Varchar,
            #[max_length = 255]
            model -> Varchar,
            #[max_length = 10]
            language -> Varchar,
            #[max_length = 255]
            display_name -> Nullable<Varchar>,
            is_enabled -> Bool,
            #[max_length = 6]
            gender -> Nullable<Varchar>,
        }
    }

    diesel::table! {
        learn_language.word_import_candidates (id) {
            id -> Int4,
            #[max_length = 255]
            source_id -> Varchar,
            #[max_length = 255]
            lemma -> Varchar,
            #[max_length = 255]
            word_type -> Nullable<Varchar>,
            occurrence_count -> Int4,
            examples -> Jsonb,
            #[max_length = 255]
            status -> Varchar,
            #[max_length = 255]
            card_id -> Nullable<Varchar>,
            created_at -> Timestamp,
            known_word_created -> Nullable<Bool>,
            #[max_length = 255]
            article -> Nullable<Varchar>,
        }
    }

    diesel::joinable!(card_audio -> cards (card_id));
    diesel::joinable!(cards -> sources (source_id));
    diesel::joinable!(documents -> sources (source_id));
    diesel::joinable!(extraction_regions -> sources (source_id));
    diesel::joinable!(pending_photos -> sources (source_id));
    diesel::joinable!(review_logs -> cards (card_id));
    diesel::joinable!(review_logs -> learning_partners (learning_partner_id));
    diesel::joinable!(sources -> learning_partners (learning_partner_id));
    diesel::joinable!(sources -> source_groups (group_id));
    diesel::joinable!(study_session_cards -> cards (card_id));
    diesel::joinable!(study_session_cards -> learning_partners (learning_partner_id));
    diesel::joinable!(study_session_cards -> study_sessions (session_id));
    diesel::joinable!(study_sessions -> sources (source_id));
    diesel::joinable!(word_import_candidates -> sources (source_id));

    diesel::allow_tables_to_appear_in_same_query!(
        api_tokens,
        audio_settings,
        card_audio,
        cards,
        chat_model_settings,
        content_items,
        document_files,
        documents,
        example_images,
        extraction_regions,
        grammar_topics,
        image_generation_jobs,
        image_model_settings,
        known_words,
        learning_partners,
        model_usage_logs,
        pending_photos,
        pomodoro_timers,
        provider_billing_issues,
        rate_limit_settings,
        review_logs,
        source_groups,
        sources,
        study_session_cards,
        study_sessions,
        voice_configurations,
        word_import_candidates,
    );
}
