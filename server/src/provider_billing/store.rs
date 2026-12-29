use chrono::{DateTime, Utc};
use diesel::{ExpressionMethods, QueryDsl, Queryable, Selectable, SelectableHelper};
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

/// Remembers the refusal `occurrence_id` of `provider` at `now`. Trouble it
/// already has keeps its beginning, and this becomes its latest refusal.
pub async fn remember(
    conn: &mut AsyncPgConnection,
    provider: &str,
    occurrence_id: Uuid,
    now: DateTime<Utc>,
) -> diesel::QueryResult<()> {
    let latest = (
        provider_billing_issues::occurrence_id.eq(occurrence_id),
        provider_billing_issues::last_detected_at.eq(now),
    );
    diesel::insert_into(provider_billing_issues::table)
        .values((
            provider_billing_issues::provider.eq(provider),
            provider_billing_issues::first_detected_at.eq(now),
            latest,
        ))
        .on_conflict(provider_billing_issues::provider)
        .do_update()
        .set(latest)
        .execute(conn)
        .await?;
    Ok(())
}

/// Forgets the trouble whose latest refusal is `occurrence_id`. A newer refusal
/// has another id, so it stays.
pub async fn resolve(conn: &mut AsyncPgConnection, occurrence_id: Uuid) -> diesel::QueryResult<()> {
    diesel::delete(
        provider_billing_issues::table
            .filter(provider_billing_issues::occurrence_id.eq(occurrence_id)),
    )
    .execute(conn)
    .await?;
    Ok(())
}
