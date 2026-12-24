import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError } from "./api"

/** Only a request turned away as too frequent is worth repeating. */
function isRateLimited(error: Error): boolean {
  return error instanceof ApiError && error.status === 429
}

/** Reports a data request that failed for good, after any retries. */
function reportFailure(error: Error) {
  toast.error("An error occurred.", { description: error.message })
}

/** The app's one `QueryClient`: every query and mutation reports its failure. */
export function createQueryClient(): QueryClient {
  const retry = (failureCount: number, error: Error) =>
    isRateLimited(error) && failureCount < 3

  return new QueryClient({
    queryCache: new QueryCache({ onError: reportFailure }),
    mutationCache: new MutationCache({ onError: reportFailure }),
    defaultOptions: {
      queries: { retry },
      mutations: { retry },
    },
  })
}
