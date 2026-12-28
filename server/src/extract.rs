//! Axum's extractors, with rejections turned into `AppError`, so every error
//! response has the same JSON shape.

use axum::extract::{FromRequest, FromRequestParts};

use crate::error::AppError;

/// The query string. A parameter given several times can be read into a `Vec`.
#[derive(FromRequestParts)]
#[from_request(via(axum_extra::extract::Query), rejection(AppError))]
pub struct Query<T>(pub T);

#[derive(FromRequestParts)]
#[from_request(via(axum::extract::Path), rejection(AppError))]
pub struct Path<T>(pub T);

/// A JSON request body. Responses use `axum::Json`.
#[derive(FromRequest)]
#[from_request(via(axum::Json), rejection(AppError))]
pub struct Json<T>(pub T);
