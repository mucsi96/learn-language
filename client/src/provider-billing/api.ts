import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { ApiError, fetchApi } from "@/lib/api"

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

/** What every page shows about billing. */
type BillingStatus = {
  /** Whether the learner may mark trouble as resolved. */
  canResolve: boolean
  /** At most one for each provider, in the order in which the trouble began. */
  issues: BillingIssue[]
}

const billingKey = ["provider-billing-issues"]

/** Leaves time for the answer within the 15 seconds in which new trouble is to be shown. */
const checkEveryMs = 10_000

/**
 * The billing trouble the product knows of. It is checked regularly while the
 * page is visible, and at once when the learner returns to the page or the
 * device is online again. `status` is what the last successful check found, and
 * `checkFailed` tells that a later one failed and none has succeeded since.
 */
export function useBillingIssues() {
  const { data, isError, isPending, errorUpdateCount, refetch } = useQuery({
    queryKey: billingKey,
    queryFn: () => fetchApi<BillingStatus>("/api/provider-billing-issues"),
    refetchInterval: checkEveryMs,
  })
  return {
    status: data,
    // Until a check has succeeded, the next one makes the query pending again.
    checkFailed: isError || (isPending && errorUpdateCount > 0),
    checkAgain: () => void refetch(),
  }
}

/** Whether a request failed because a provider refused the work for billing reasons. */
export function isBillingRefusal(error: unknown): boolean {
  return error instanceof ApiError && error.status === 402
}

/** Checks now, for when AI work has ended that a provider may have refused for billing reasons. */
export function refreshBillingIssues(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: billingKey })
}

/**
 * Marks the trouble of one refusal as resolved, after which `useBillingIssues`
 * has what is left: a newer refusal of the same provider stays.
 */
export function useResolveBilling() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (occurrenceId: string) =>
      fetchApi<BillingStatus>(`/api/provider-billing-issues/${occurrenceId}`, {
        method: "DELETE",
      }),
    onSuccess: async (left) => {
      // A check still under way may answer with the trouble as it was before.
      await queryClient.cancelQueries({ queryKey: billingKey })
      queryClient.setQueryData<BillingStatus>(billingKey, left)
    },
  })
}
