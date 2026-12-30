import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { isBillingRefusal, refreshBillingIssues } from "@/provider-billing/api"
import { ApiError } from "./api"
import { retryDelay, shouldRetry } from "./rate-limit"

/** Tells the learner that something failed for good, such as a data request after any retries. */
export function reportFailure(error: Error) {
  toast.error("An error occurred.", { description: error.message })
}

/** Waits as the service asks, else backs off. */
function delayBeforeRetry(attempt: number, error: Error): number {
  const retryAfter = error instanceof ApiError ? error.retryAfter : null
  return retryDelay(attempt, retryAfter, Date.now(), Math.random())
}

/**
 * The app's one `QueryClient`: every query and mutation quietly retries
 * rate-limited requests and reports its final failure, except for those with
 * `meta: { silent: true }`, whose failure is no matter for the learner.
 * A failure for billing reasons also has the billing alerts checked at once.
 */
export function createQueryClient(): QueryClient {
  function checkBillingAfter(error: Error) {
    if (isBillingRefusal(error)) void refreshBillingIssues(queryClient)
  }
  const queryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (!query.meta?.silent) reportFailure(error)
        checkBillingAfter(error)
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (!mutation.meta?.silent) reportFailure(error)
        checkBillingAfter(error)
      },
    }),
    defaultOptions: {
      queries: { retry: shouldRetry, retryDelay: delayBeforeRetry },
      mutations: { retry: shouldRetry, retryDelay: delayBeforeRetry },
    },
  })
  return queryClient
}
