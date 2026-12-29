import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** Billing trouble at an AI provider that is not resolved. */
export type BillingIssue = {
  /** Names the provider's latest billing refusal. */
  occurrenceId: string
  /** The provider's name, such as "OpenAI". */
  provider: string
  /** What is wrong and what to do about it. */
  reason: string
  billingUrl: string
  /** When the provider last refused work, as an ISO 8601 time in UTC. */
  lastDetectedAt: string
}

/** Leaves time for the answer within the 15 seconds in which new trouble is to be shown. */
const checkEveryMs = 10_000

/**
 * The billing trouble the product knows of, at most one for each provider, in
 * the order in which it began. It is checked regularly while the page is
 * visible, and at once when the learner returns to the page or the device is
 * online again.
 */
export function useBillingIssues() {
  return useQuery({
    queryKey: ["provider-billing-issues"],
    queryFn: () =>
      fetchApi<{ issues: BillingIssue[] }>("/api/provider-billing-issues"),
    select: ({ issues }) => issues,
    refetchInterval: checkEveryMs,
  })
}
