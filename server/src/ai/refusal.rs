//! Tells whether a provider refused a call for billing reasons.

use reqwest::StatusCode;
use serde_json::Value;

use crate::provider_billing::BillingProvider;

/// Codes for being asked to slow down.
const THROTTLING_CODES: [&str; 5] = [
    "rate_limit_exceeded",
    "slow_down",
    "concurrent_limit_exceeded",
    "too_many_concurrent_requests",
    "system_busy",
];

/// What messages about billing say, in lower case.
const BILLING_PHRASES: [&str; 11] = [
    "credit balance",
    "no credits",
    "not enough credits",
    "insufficient credits",
    "exceeded your current quota",
    "exceeds your quota",
    "spend cap",
    "spend limit",
    "spending limit",
    "billing limit",
    "billing hard limit",
];

/// The codes with which `provider` names billing as its reason.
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
    let has_code = |known: &[&str]| codes.iter().flatten().any(|code| known.contains(code));
    if has_code(billing_codes(provider)) {
        return true;
    }
    if has_code(&THROTTLING_CODES) {
        return false;
    }
    let message = message.unwrap_or_default().to_lowercase();
    BILLING_PHRASES
        .iter()
        .chain(own_billing_phrases(provider))
        .any(|phrase| message.contains(phrase))
}

/// The codes and the message with which `provider` explains a refusal.
fn reason(provider: BillingProvider, body: &Value) -> ([Option<&str>; 3], Option<&str>) {
    match provider {
        BillingProvider::OpenAi | BillingProvider::Anthropic => {
            let error = &body["error"];
            let codes = [
                &error["code"],
                &error["type"],
                &error["details"]["error_code"],
            ];
            (codes.map(Value::as_str), error["message"].as_str())
        }
        BillingProvider::ElevenLabs => {
            let detail = &body["detail"];
            let codes = [&detail["code"], &detail["status"], &detail["type"]];
            (codes.map(Value::as_str), detail["message"].as_str())
        }
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::BillingProvider::{Anthropic, ElevenLabs, OpenAi};
    use super::*;

    const PROVIDERS: [BillingProvider; 3] = [OpenAi, Anthropic, ElevenLabs];

    /// A refusal as `provider` words it, with its reason at `key`.
    fn refusal(provider: BillingProvider, key: &str, code: &str, message: &str) -> Value {
        let mut reason = json!({ "message": message });
        reason[key] = code.into();
        match provider {
            OpenAi | Anthropic => json!({ "error": reason }),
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
            "You exceeded your current quota, please check your plan and billing details.",
            "This request exceeds your quota of characters.",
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
        let spend_cap = refusal(Anthropic, "type", "rate_limit_error", everywhere[6]);
        assert!(is_billing_with(Anthropic, 429, &spend_cap));
    }

    #[test]
    fn some_wordings_count_for_one_provider_only() {
        let cases = [
            (
                Anthropic,
                "You have reached your specified API usage limits.",
            ),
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
        ];
        for (provider, code, message) in cases {
            let body = refusal(provider, "code", code, message);
            assert!(!is_billing_with(provider, 429, &body), "{code}");
        }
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
            (ElevenLabs, "quota_exceeded"),
        ] {
            let body = refusal(provider, "code", code, "You have no credits remaining.");
            for status in [500, 503, 529] {
                assert!(!is_billing_with(provider, status, &body), "{provider:?}");
            }
        }
    }
}
