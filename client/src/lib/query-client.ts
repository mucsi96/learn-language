import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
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
 * rate-limited requests and reports its final failure, except for a mutation
 * with `meta: { silent: true }`, whose failure is no matter for the learner.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: reportFailure }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (!mutation.meta?.silent) reportFailure(error)
      },
    }),
    defaultOptions: {
      queries: { retry: shouldRetry, retryDelay: delayBeforeRetry },
      mutations: { retry: shouldRetry, retryDelay: delayBeforeRetry },
    },
  })
}
