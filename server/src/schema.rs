// @generated automatically by Diesel CLI.

pub mod learn_language {
    diesel::table! {
        learn_language.documents (id) {
            id -> Int4,
            #[max_length = 255]
            source_id -> Varchar,
            #[max_length = 255]
            file_name -> Varchar,
            page_number -> Nullable<Int4>,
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

    diesel::joinable!(documents -> sources (source_id));
    diesel::joinable!(sources -> learning_partners (learning_partner_id));
    diesel::joinable!(sources -> source_groups (group_id));

    diesel::allow_tables_to_appear_in_same_query!(
        documents,
        learning_partners,
        source_groups,
        sources,
    );
}
