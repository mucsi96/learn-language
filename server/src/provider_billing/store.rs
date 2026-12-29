use chrono::{DateTime, Utc};
use diesel::{QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use uuid::Uuid;

use crate::schema::learn_language::provider_billing_issues;

/// Billing trouble at a provider that is not resolved.
#[derive(Queryable, Selectable)]
#[diesel(table_name = provider_billing_issues)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Issue {
    pub provider: String,
    pub occurrence_id: Uuid,
    pub last_detected_at: DateTime<Utc>,
}

/// The trouble of every provider that has any, in the order in which it began.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<Issue>> {
    provider_billing_issues::table
        .order((
            provider_billing_issues::first_detected_at,
            provider_billing_issues::provider,
        ))
        .select(Issue::as_select())
        .load(conn)
        .await
}
