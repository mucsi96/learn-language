// The billing alerts, which every page shows between its header and its content.
import type { Locator, Page } from "@playwright/test";

/** A provider whose billing trouble raises an alert, as the alert names it. */
export type BillingProvider = "OpenAI" | "Anthropic" | "ElevenLabs";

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
