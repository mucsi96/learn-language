//! How many images each image model makes for an example. A model with the
//! count 0 is disabled.

use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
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

/// Every offered image model: its full name, which includes the quality it
/// draws in, and the label the learner sees. In the order the Image Models
/// page shows them.
const MODELS: [(&str, &str); 4] = [
    ("gpt-image-2.6-sunburst-medium", "GPT Image 2.6 Sunburst"),
    ("gpt-image-2.6-flare-medium", "GPT Image 2.6 Flare"),
    ("gpt-image-2.5-sunburst-medium", "GPT Image 2.5 Sunburst"),
    ("gpt-image-2.5-flare-medium", "GPT Image 2.5 Flare"),
];

/// The full name of an offered image model.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct ModelName(String);

impl TryFrom<String> for ModelName {
    type Error = &'static str;

    fn try_from(name: String) -> Result<Self, Self::Error> {
        if MODELS.iter().any(|(offered, _)| *offered == name) {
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
struct ImageModel {
    name: &'static str,
    label: &'static str,
    image_count: i32,
}

/// Every offered model, in the order the Image Models page shows them. What is
/// remembered for a model that is not offered is left out.
async fn list(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Vec<ImageModel>>, AppError> {
    let counts = store::counts(&mut conn).await?;
    let models = MODELS
        .into_iter()
        .map(|(name, label)| ImageModel {
            name,
            label,
            image_count: counts.get(name).copied().unwrap_or(0),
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
