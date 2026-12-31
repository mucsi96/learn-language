// The billing alerts, which every page shows between its header and its content, and how the
// providers refuse work: for billing reasons, which raises an alert, and for others.
import type { Locator, Page } from "@playwright/test";
import type { Refusal } from "./ai.ts";

/** A provider whose billing trouble raises an alert, as the alert names it. */
export type BillingProvider = "OpenAI" | "Anthropic" | "xAI" | "Google Gemini" | "ElevenLabs";

export const billingAlert = (page: Page, provider: BillingProvider) =>
  page.getByRole("alert", { name: `${provider} billing needs attention`, exact: true });

/** The headings of all billing alerts, from top to bottom. */
export const billingAlertHeadings = (page: Page) =>
  page.getByRole("alert").getByRole("heading", { name: /billing needs attention$/ });

/** The link of `alert` to the billing page of `provider`. */
export const billingLink = (alert: Locator, provider: BillingProvider) =>
  alert.getByRole("link", { name: `Open ${provider} billing`, exact: true });

/** The button of `alert` that marks its trouble as resolved. */
export const resolveButton = (alert: Locator) =>
  alert.getByRole("button", { name: "I've resolved billing", exact: true });

/** The reason the app gives for work that failed because `provider` refused it for billing reasons. */
export const billingReason = (provider: BillingProvider) =>
  `${provider} reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation.`;

/** A refusal in OpenAI's shape. */
export const openAiRefusal = (status: number, type: string | null, code: string | null, message: string): Refusal => ({
  status,
  body: { error: { message, type, param: null, code } },
});

/** A refusal in Anthropic's shape. */
const anthropicRefusal = (status: number, type: string, message: string): Refusal => ({
  status,
  body: { type: "error", error: { type, message }, request_id: "req_1" },
});

/** A refusal in xAI's shape. */
const xaiRefusal = (status: number, code: string, message: string): Refusal => ({
  status,
  body: { code, error: message },
});

/** What xAI gives as its code when permission is missing, which includes missing credits. */
const xaiNoPermission = "The caller does not have permission to execute the specified operation";

/** A refusal in Google's shape: `status` is its word for the kind of refusal, and `reason` tells more when there is one. */
export const geminiRefusal = (code: number, status: string, message: string, reason?: string): Refusal => ({
  status: code,
  body: {
    error: {
      code,
      message,
      status,
      details:
        reason === undefined
          ? []
          : [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason, domain: "googleapis.com" }],
    },
  },
});

/** A refusal in ElevenLabs' shape. */
const elevenLabsRefusal = (status: number, code: string, message: string): Refusal => ({
  status,
  body: { detail: { status: code, message } },
});

/** ElevenLabs' answer to any request while it has a fault of its own. */
export const providerUnavailable = elevenLabsRefusal(503, "service_unavailable", "Provider unavailable");

/** ElevenLabs' refusal of a key it does not know, which names an account. */
export const incorrectKey = elevenLabsRefusal(401, "invalid_api_key", "Incorrect key provided for account 4711");

/** Refusals for billing reasons of each provider, by what tells the reason. */
export const billingRefusals = {
  OpenAI: {
    insufficient_quota: openAiRefusal(
      429,
      "insufficient_quota",
      "insufficient_quota",
      "You have no credits remaining.",
    ),
    "exceeded quota": openAiRefusal(
      429,
      null,
      null,
      "You exceeded your current quota, please check your plan and billing details.",
    ),
  },
  Anthropic: {
    "low credit balance": anthropicRefusal(
      400,
      "invalid_request_error",
      "Your credit balance is too low to access the Anthropic API.",
    ),
    "monthly spend cap": anthropicRefusal(
      429,
      "rate_limit_error",
      "Your organization has reached its monthly spend cap.",
    ),
    "payment required": anthropicRefusal(402, "billing_error", "Check your payment method."),
  },
  xAI: {
    "no credits yet": xaiRefusal(
      403,
      xaiNoPermission,
      "Your team doesn't have any credits yet. Please purchase credits to use the API.",
    ),
    "exhausted credits": xaiRefusal(403, xaiNoPermission, "You have exhausted your credits."),
    "exceeded spending limit": xaiRefusal(403, xaiNoPermission, "You have exceeded your spending limit."),
    "reached spending limit": xaiRefusal(403, xaiNoPermission, "You have reached your spending limit."),
    "payment required": xaiRefusal(402, "Payment required", "Check your payment method."),
  },
  "Google Gemini": {
    "billing disabled": geminiRefusal(
      403,
      "PERMISSION_DENIED",
      "Billing is disabled for this project. Please enable billing.",
    ),
    BILLING_DISABLED: geminiRefusal(
      403,
      "PERMISSION_DENIED",
      "This API method requires billing to be enabled.",
      "BILLING_DISABLED",
    ),
    "billing not enabled": geminiRefusal(400, "FAILED_PRECONDITION", "Billing is not enabled."),
    "enable billing": geminiRefusal(
      400,
      "FAILED_PRECONDITION",
      "Please enable billing on your Google Cloud project.",
    ),
    "billing account disabled": geminiRefusal(403, "PERMISSION_DENIED", "The billing account is disabled."),
    "billing account closed": geminiRefusal(403, "PERMISSION_DENIED", "The billing account is closed."),
    "billing account suspended": geminiRefusal(403, "PERMISSION_DENIED", "The billing account is suspended."),
    "billing account not active": geminiRefusal(403, "PERMISSION_DENIED", "The billing account is not active."),
    "paid plan required": geminiRefusal(400, "FAILED_PRECONDITION", "A paid plan is required."),
    "payment required": geminiRefusal(402, "RESOURCE_EXHAUSTED", "Check your payment method."),
  },
  ElevenLabs: {
    quota_exceeded: elevenLabsRefusal(401, "quota_exceeded", "This request exceeds your quota of characters."),
    subscription_required: elevenLabsRefusal(
      403,
      "subscription_required",
      "This voice is not available to your account.",
    ),
    "payment required": elevenLabsRefusal(402, "payment_required", "Not enough credits."),
  },
} satisfies Record<BillingProvider, Record<string, Refusal>>;

const invalidKey = "Invalid API key";
const noPermission = "Permission denied";
const invalidInput = "Invalid input";
const tooManyRequests = "Rate limit exceeded. Retry in 30 seconds.";
const ownFault = "The server had an error while processing your request.";

/** Failures of each provider that have nothing to do with billing. */
export const otherFailures: Record<BillingProvider, Refusal[]> = {
  OpenAI: [
    openAiRefusal(401, "invalid_request_error", "invalid_api_key", invalidKey),
    openAiRefusal(403, "invalid_request_error", null, noPermission),
    openAiRefusal(400, "invalid_request_error", null, invalidInput),
    openAiRefusal(429, "requests", "rate_limit_exceeded", tooManyRequests),
    openAiRefusal(500, "server_error", null, ownFault),
    "no answer",
  ],
  Anthropic: [
    anthropicRefusal(401, "authentication_error", invalidKey),
    anthropicRefusal(403, "permission_error", noPermission),
    anthropicRefusal(400, "invalid_request_error", invalidInput),
    anthropicRefusal(429, "rate_limit_error", tooManyRequests),
    anthropicRefusal(500, "api_error", ownFault),
    "no answer",
  ],
  xAI: [
    xaiRefusal(401, "Unauthenticated", invalidKey),
    xaiRefusal(403, xaiNoPermission, noPermission),
    xaiRefusal(400, "Client specified an invalid argument", invalidInput),
    xaiRefusal(429, "Too many requests", tooManyRequests),
    xaiRefusal(500, "Internal error", ownFault),
    "no answer",
  ],
  "Google Gemini": [
    geminiRefusal(400, "INVALID_ARGUMENT", invalidKey, "API_KEY_INVALID"),
    geminiRefusal(403, "PERMISSION_DENIED", noPermission),
    geminiRefusal(400, "INVALID_ARGUMENT", invalidInput),
    geminiRefusal(429, "RESOURCE_EXHAUSTED", tooManyRequests),
    geminiRefusal(500, "INTERNAL", ownFault),
    "no answer",
  ],
  ElevenLabs: [
    elevenLabsRefusal(401, "invalid_api_key", invalidKey),
    elevenLabsRefusal(403, "missing_permissions", noPermission),
    elevenLabsRefusal(400, "invalid_input", invalidInput),
    elevenLabsRefusal(429, "too_many_concurrent_requests", tooManyRequests),
    elevenLabsRefusal(500, "internal_error", ownFault),
    "no answer",
  ],
};
