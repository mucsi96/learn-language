//! How many images each image model makes for an example. A model with the
//! count 0 is disabled.

use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new().route("/image-model-settings", get(list).put(change))
}

/// An image model the product offers.
pub struct ImageModel {
    /// Its full name, which includes the quality it draws in.
    pub name: &'static str,
    /// What the learner sees.
    pub label: &'static str,
    /// The name its provider knows it by.
    pub provider_model: &'static str,
}

/// Every offered image model, in the order the Image Models page shows them.
static MODELS: [ImageModel; 4] = [
    ImageModel {
        name: "gpt-image-2.6-sunburst-medium",
        label: "GPT Image 2.6 Sunburst",
        provider_model: "gpt-image-2.6-sunburst",
    },
    ImageModel {
        name: "gpt-image-2.6-flare-medium",
        label: "GPT Image 2.6 Flare",
        provider_model: "gpt-image-2.6-flare",
    },
    ImageModel {
        name: "gpt-image-2.5-sunburst-medium",
        label: "GPT Image 2.5 Sunburst",
        provider_model: "gpt-image-2.5-sunburst",
    },
    ImageModel {
        name: "gpt-image-2.5-flare-medium",
        label: "GPT Image 2.5 Flare",
        provider_model: "gpt-image-2.5-flare",
    },
];

/// Every enabled model with its image count, which is above 0, in the order
/// the Image Models page shows them.
pub async fn enabled_models(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<Vec<(&'static ImageModel, usize)>> {
    let counts = store::counts(conn).await?;
    let enabled = MODELS
        .iter()
        .filter_map(|model| {
            let count = usize::try_from(*counts.get(model.name)?).ok()?;
            (count > 0).then_some((model, count))
        })
        .collect();
    Ok(enabled)
}

/// The full name of an offered image model.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct ModelName(String);

impl TryFrom<String> for ModelName {
    type Error = &'static str;

    fn try_from(name: String) -> Result<Self, Self::Error> {
        if MODELS.iter().any(|model| model.name == name) {
            Ok(Self(name))
        } else {
            Err("not an image model the product offers")
        }
    }
}

/// How many images a model makes per example: at least 0.
#[derive(Deserialize)]
#[serde(try_from = "i32")]
struct ImageCount(i32);

impl TryFrom<i32> for ImageCount {
    type Error = &'static str;

    fn try_from(count: i32) -> Result<Self, Self::Error> {
        if count >= 0 {
            Ok(Self(count))
        } else {
            Err("an image count cannot be negative")
        }
    }
}

/// An offered image model with its image count.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ModelCount {
    name: &'static str,
    label: &'static str,
    image_count: i32,
}

/// Every offered model, in the order the Image Models page shows them. What is
/// remembered for a model that is not offered is left out.
async fn list(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Vec<ModelCount>>, AppError> {
    let counts = store::counts(&mut conn).await?;
    let models = MODELS
        .iter()
        .map(|model| ModelCount {
            name: model.name,
            label: model.label,
            image_count: counts.get(model.name).copied().unwrap_or(0),
        })
        .collect();
    Ok(Json(models))
}

/// What the Image Models page sends to set the image count of one model.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct CountChange {
    model: ModelName,
    image_count: ImageCount,
}

async fn change(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(change): extract::Json<CountChange>,
) -> Result<StatusCode, AppError> {
    store::set_count(&mut conn, &change.model.0, change.image_count.0).await?;
    Ok(StatusCode::NO_CONTENT)
}
