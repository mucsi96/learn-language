//! Tells why a provider refused a call, and whether for billing reasons.

use std::iter;

use reqwest::StatusCode;
use serde_json::Value;

use crate::provider_billing::BillingProvider;

/// Codes for being asked to slow down.
const THROTTLING_CODES: [&str; 6] = [
    "rate_limit_exceeded",
    "RATE_LIMIT_EXCEEDED",
    "slow_down",
    "concurrent_limit_exceeded",
    "too_many_concurrent_requests",
    "system_busy",
];

/// What messages about billing say, in lower case.
const BILLING_PHRASES: [&str; 9] = [
    "credit balance",
    "no credits",
    "not enough credits",
    "insufficient credits",
    "spend cap",
    "spend limit",
    "spending limit",
    "billing limit",
    "billing hard limit",
];

/// What messages about a used-up quota say, in lower case. Google words its
/// temporary limits like this, so there they tell nothing about billing.
const QUOTA_PHRASES: [&str; 2] = ["exceeded your current quota", "exceeds your quota"];

/// The codes with which `provider` names billing as its reason, if it has any.
fn billing_codes(provider: BillingProvider) -> &'static [&'static str] {
    match provider {
        BillingProvider::OpenAi => &[
            "insufficient_quota",
            "credit_balance_exhausted",
            "billing_hard_limit_reached",
            "billing_not_active",
            "organization_spend_limit_exceeded",
            "project_spend_limit_exceeded",
            "api_key_spend_limit_exceeded",
            "organization_usage_limit_exceeded",
        ],
        BillingProvider::Anthropic => &["billing_error", "enforced_spend_limit_reached"],
        // Missing credits have the code of any missing permission.
        BillingProvider::Xai => &[],
        // Its RESOURCE_EXHAUSTED is no such code: spent credits have it, but temporary limits too.
        BillingProvider::Google => &["BILLING_DISABLED"],
        BillingProvider::ElevenLabs => &[
            "quota_exceeded",
            "insufficient_credits",
            "payment_required",
            "subscription_required",
            // The current plan does not include it.
            "feature_not_available",
        ],
    }
}

/// What only messages of `provider` say about billing, in lower case.
fn own_billing_phrases(provider: BillingProvider) -> &'static [&'static str] {
    match provider {
        BillingProvider::OpenAi => &[],
        // A limit the owner has set for the account.
        BillingProvider::Anthropic => &["specified api usage limits"],
        BillingProvider::Xai => &[
            // After "doesn't", whose apostrophe can be of either kind.
            "have any credits",
            "exhausted your credits",
            "used all available credits",
            "run out of credits",
        ],
        BillingProvider::Google => &[
            "billing is disabled",
            "billing is not enabled",
            "enable billing",
            "billing account is disabled",
            "billing account is closed",
            "billing account is suspended",
            "billing account is not active",
            "paid plan is required",
            "requires a paid plan",
            "credits are depleted",
            "spending cap",
        ],
        BillingProvider::ElevenLabs => &[
            "paid plan",
            "paid subscription",
            "upgrade your plan",
            "upgrade your subscription",
        ],
    }
}

/// Whether `provider` refused a call for billing reasons, by the `status` and the
/// JSON `body` of its answer, null when it has none.
///
/// The wording only decides when no code does: Anthropic reports a low balance
/// under the code of any invalid request, while a message about throttling can
/// advise a higher plan.
pub fn is_billing(provider: BillingProvider, status: StatusCode, body: &Value) -> bool {
    if !status.is_client_error() {
        return false;
    }
    if status == StatusCode::PAYMENT_REQUIRED {
        return true;
    }
    let (codes, message) = reason(provider, body);
    let has_code = |known: &[&str]| codes.iter().any(|code| known.contains(code));
    if has_code(billing_codes(provider)) {
        return true;
    }
    if has_code(&THROTTLING_CODES) {
        return false;
    }
    let quota_phrases: &[&str] = match provider {
        BillingProvider::Google => &[],
        _ => &QUOTA_PHRASES,
    };
    let message = message.unwrap_or_default().to_lowercase();
    BILLING_PHRASES
        .iter()
        .chain(quota_phrases)
        .chain(own_billing_phrases(provider))
        .any(|phrase| message.contains(phrase))
}

/// The message with which `provider` explains a refusal in the JSON `body` of its
/// answer, if it has one.
pub fn message(provider: BillingProvider, body: &Value) -> Option<&str> {
    let (_, message) = reason(provider, body);
    message.map(str::trim).filter(|message| !message.is_empty())
}

/// The codes and the message with which `provider` explains a refusal.
fn reason(provider: BillingProvider, body: &Value) -> (Vec<&str>, Option<&str>) {
    let (codes, message) = match provider {
        BillingProvider::OpenAi | BillingProvider::Anthropic => {
            let error = &body["error"];
            let codes = vec![
                &error["code"],
                &error["type"],
                &error["details"]["error_code"],
            ];
            (codes, &error["message"])
        }
        BillingProvider::Xai => {
            let error = &body["error"];
            // Some of its APIs nest the message as OpenAI does.
            let message = if error.is_string() {
                error
            } else {
                &error["message"]
            };
            (vec![&body["code"]], message)
        }
        BillingProvider::Google => {
            let error = &body["error"];
            let details = error["details"].as_array().into_iter().flatten();
            let codes = iter::once(&error["status"])
                .chain(details.map(|detail| &detail["reason"]))
                .collect();
            (codes, &error["message"])
        }
        BillingProvider::ElevenLabs => {
            let detail = &body["detail"];
            let codes = vec![&detail["code"], &detail["status"], &detail["type"]];
            (codes, &detail["message"])
        }
    };
    let codes = codes.into_iter().filter_map(Value::as_str).collect();
    (codes, message.as_str())
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::BillingProvider::{Anthropic, ElevenLabs, Google, OpenAi, Xai};
    use super::*;

    const PROVIDERS: [BillingProvider; 5] = [OpenAi, Anthropic, Xai, Google, ElevenLabs];

    /// A refusal as `provider` words it, with its reason at `key`. xAI and Google have
    /// only one place for it here.
    fn refusal(provider: BillingProvider, key: &str, code: &str, message: &str) -> Value {
        let mut reason = json!({ "message": message });
        reason[key] = code.into();
        match provider {
            OpenAi | Anthropic => json!({ "error": reason }),
            Xai => json!({ "code": code, "error": message }),
            Google => json!({ "error": { "status": code, "message": message } }),
            ElevenLabs => json!({ "detail": reason }),
        }
    }

    fn is_billing_with(provider: BillingProvider, status: u16, body: &Value) -> bool {
        is_billing(provider, StatusCode::from_u16(status).unwrap(), body)
    }

    #[test]
    fn codes_that_name_billing_count_wherever_the_provider_puts_them() {
        let cases = [
            (OpenAi, "code", "insufficient_quota"),
            (OpenAi, "type", "insufficient_quota"),
            (OpenAi, "code", "credit_balance_exhausted"),
            (OpenAi, "code", "billing_hard_limit_reached"),
            (OpenAi, "code", "billing_not_active"),
            (OpenAi, "code", "organization_spend_limit_exceeded"),
            (OpenAi, "code", "project_spend_limit_exceeded"),
            (OpenAi, "code", "api_key_spend_limit_exceeded"),
            (OpenAi, "code", "organization_usage_limit_exceeded"),
            (Anthropic, "type", "billing_error"),
            (Anthropic, "code", "enforced_spend_limit_reached"),
            (ElevenLabs, "status", "quota_exceeded"),
            (ElevenLabs, "code", "insufficient_credits"),
            (ElevenLabs, "type", "payment_required"),
            (ElevenLabs, "code", "subscription_required"),
            (ElevenLabs, "code", "feature_not_available"),
        ];
        for (provider, key, code) in cases {
            let body = refusal(provider, key, code, "Refused.");
            assert!(is_billing_with(provider, 403, &body), "{provider:?} {code}");
        }
        let details = json!({ "error": {
            "type": "rate_limit_error",
            "message": "Refused.",
            "details": { "error_code": "enforced_spend_limit_reached" },
        } });
        assert!(is_billing_with(Anthropic, 429, &details));
        let details = json!({ "error": {
            "status": "PERMISSION_DENIED",
            "message": "Refused.",
            "details": [
                { "links": [{ "url": "https://example.com" }] },
                { "reason": "BILLING_DISABLED" },
            ],
        } });
        assert!(is_billing_with(Google, 403, &details));
    }

    #[test]
    fn a_code_of_another_provider_does_not_count() {
        let body = refusal(OpenAi, "code", "feature_not_available", "Refused.");
        assert!(!is_billing_with(OpenAi, 403, &body));
    }

    #[test]
    fn messages_about_billing_count_without_a_code_that_names_it() {
        let everywhere = [
            "Your CREDIT BALANCE is too low.",
            "You have no credits remaining.",
            "Not enough credits.",
            "Insufficient credits for this request.",
            "Your organization has reached its monthly spend cap.",
            "The project's spend limit is reached.",
            "The monthly spending limit is reached.",
            "Billing limit reached.",
            "Billing hard limit has been reached.",
        ];
        for provider in PROVIDERS {
            for message in everywhere {
                let body = refusal(provider, "type", "invalid_request_error", message);
                assert!(
                    is_billing_with(provider, 400, &body),
                    "{provider:?} {message}"
                );
            }
        }
        // Anthropic's type for throttling is also that of a reached spend cap.
        let spend_cap = refusal(Anthropic, "type", "rate_limit_error", everywhere[4]);
        assert!(is_billing_with(Anthropic, 429, &spend_cap));
    }

    #[test]
    fn a_used_up_quota_counts_for_every_provider_but_google() {
        for provider in PROVIDERS {
            for message in [
                "You exceeded your current quota, please check your plan and billing details.",
                "This request exceeds your quota of characters.",
            ] {
                let body = refusal(provider, "type", "RESOURCE_EXHAUSTED", message);
                assert_eq!(
                    is_billing_with(provider, 429, &body),
                    !matches!(provider, Google),
                    "{provider:?} {message}"
                );
                assert!(is_billing_with(provider, 402, &body), "{provider:?}");
            }
        }
    }

    #[test]
    fn exhausted_resources_of_google_count_when_the_message_names_billing() {
        for message in [
            "Your prepayment credits are depleted.",
            "Your project has exceeded its monthly spending cap.",
            "You exceeded your current quota. Please enable billing.",
        ] {
            let body = refusal(Google, "status", "RESOURCE_EXHAUSTED", message);
            assert!(is_billing_with(Google, 429, &body), "{message}");
        }
    }

    #[test]
    fn some_wordings_count_for_one_provider_only() {
        let cases = [
            (
                Anthropic,
                "You have reached your specified API usage limits.",
            ),
            (
                Xai,
                "Your team doesn't have any credits yet. Please purchase credits to use the API.",
            ),
            (Xai, "Your team doesn\u{2019}t have any credits yet."),
            (Xai, "You have exhausted your credits."),
            (Xai, "Your team has used all available credits."),
            (Xai, "You have run out of credits."),
            (Google, "Billing is disabled for this project."),
            (Google, "Billing is not enabled."),
            (
                Google,
                "Please enable billing on your Google Cloud project.",
            ),
            (Google, "The billing account is disabled."),
            (Google, "The billing account is closed."),
            (Google, "The billing account is suspended."),
            (Google, "The billing account is not active."),
            (Google, "A paid plan is required."),
            (Google, "This model requires a paid plan."),
            (Google, "Your prepayment credits are depleted."),
            (Google, "Your project has exceeded its spending cap."),
            (ElevenLabs, "This voice needs a paid plan."),
            (ElevenLabs, "This voice needs a paid subscription."),
            (ElevenLabs, "Please upgrade your plan to use this model."),
            (ElevenLabs, "Upgrade your subscription to use this model."),
        ];
        for (provider, message) in cases {
            let body = refusal(provider, "type", "invalid_request", message);
            assert!(is_billing_with(provider, 403, &body), "{message}");
            let body = refusal(OpenAi, "type", "invalid_request", message);
            assert!(!is_billing_with(OpenAi, 403, &body), "{message}");
        }
    }

    #[test]
    fn the_message_of_xai_counts_wherever_it_is() {
        for (message, counts) in [
            ("You have exhausted your credits.", true),
            ("You have reached your spending limit.", true),
            ("Permission denied", false),
        ] {
            for body in [
                json!({ "code": "permission-denied", "error": message }),
                json!({ "error": { "code": "permission-denied", "message": message } }),
            ] {
                assert_eq!(is_billing_with(Xai, 403, &body), counts, "{body}");
            }
        }
    }

    #[test]
    fn requiring_payment_counts_whatever_the_body_says() {
        let bodies = [
            Value::Null,
            json!("Payment required"),
            json!({ "error": "Payment required" }),
            refusal(OpenAi, "code", "rate_limit_exceeded", "Slow down."),
        ];
        for provider in PROVIDERS {
            for body in &bodies {
                assert!(is_billing_with(provider, 402, body), "{provider:?} {body}");
            }
        }
    }

    #[test]
    fn throttling_does_not_count_whatever_it_advises() {
        let cases = [
            (
                OpenAi,
                "rate_limit_exceeded",
                "Add a payment method or raise your spend limit for a higher rate.",
            ),
            (OpenAi, "slow_down", "Not enough credits for a higher rate."),
            (
                ElevenLabs,
                "concurrent_limit_exceeded",
                "Upgrade your subscription for more requests at a time.",
            ),
            (
                ElevenLabs,
                "too_many_concurrent_requests",
                "Upgrade your plan for more requests at a time.",
            ),
            (ElevenLabs, "system_busy", "A paid plan has priority."),
            (
                Xai,
                "rate_limit_exceeded",
                "Raise your spending limit for a higher rate.",
            ),
        ];
        for (provider, code, message) in cases {
            let body = refusal(provider, "code", code, message);
            assert!(!is_billing_with(provider, 429, &body), "{code}");
        }
        let details = json!({ "error": {
            "status": "RESOURCE_EXHAUSTED",
            "message": "Too many requests. Enable billing for higher limits.",
            "details": [{ "reason": "RATE_LIMIT_EXCEEDED" }],
        } });
        assert!(!is_billing_with(Google, 429, &details));
    }

    #[test]
    fn other_refusals_do_not_count() {
        let messages = [
            "Invalid API key",
            "Permission denied",
            "Invalid input",
            "Rate limit exceeded. Retry in 30 seconds.",
        ];
        for provider in PROVIDERS {
            for message in messages {
                let body = refusal(provider, "type", "invalid_request_error", message);
                assert!(
                    !is_billing_with(provider, 400, &body),
                    "{provider:?} {message}"
                );
            }
            for body in [Value::Null, json!("no credits"), json!([])] {
                assert!(
                    !is_billing_with(provider, 403, &body),
                    "{provider:?} {body}"
                );
            }
        }
    }

    #[test]
    fn a_fault_of_the_provider_does_not_count() {
        for (provider, code) in [
            (OpenAi, "insufficient_quota"),
            (Anthropic, "billing_error"),
            (Xai, "internal"),
            (Google, "BILLING_DISABLED"),
            (ElevenLabs, "quota_exceeded"),
        ] {
            let body = refusal(provider, "code", code, "You have no credits remaining.");
            for status in [500, 503, 529] {
                assert!(!is_billing_with(provider, status, &body), "{provider:?}");
            }
        }
    }
}
