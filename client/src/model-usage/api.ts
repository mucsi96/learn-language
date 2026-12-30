import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"
import type { Task } from "./tasks"

/** The kind of model a call was made to. */
export type CallType = "CHAT" | "IMAGE" | "AUDIO"

/** A remembered AI call. An amount that is not known, or not of its type, is `null`. */
export type Call = {
  id: number
  /** The moment it was made (ISO 8601). */
  createdAt: string
  type: CallType
  model: string
  /** What it was made for; see `taskName`. */
  task: string
  inputTokens: number | null
  outputTokens: number | null
  inputCharacters: number | null
  imageCount: number | null
  /** How many calls of this cost one US dollar pays for; 0 when it cost nothing or its cost is not known. */
  callsPerDollar: number
  processingTimeMs: number | null
  /** What a chat model answered; `null` when there is nothing to show. */
  response: string | null
  /** The learner's rating from 1 to 5; `null` when not rated. */
  rating: number | null
  /**
   * The listed call with the primary answer to the same request, which may be
   * this one; `null` when no other listed call answered it.
   */
  primaryCallId: number | null
}

/** Which calls are meant: those that match everything that is not `null`. */
export type CallFilter = {
  /** From the start of the day up to, but not including, its end. */
  day: { dayStart: Date; dayEnd: Date } | null
  type: CallType | null
  task: Task | null
}

/** Which calls to clear: always those of one day, never the whole log. */
export type ClearFilter = CallFilter & { day: NonNullable<CallFilter["day"]> }

/** How a model did at a task, over all its remembered calls. */
export type ModelSummary = {
  /** See `taskName`. */
  task: string
  model: string
  totalCalls: number
  ratedCalls: number
  /** To two decimals; `null` without rated calls. */
  averageRating: number | null
  /** A decimal string, which keeps the sum exact. */
  totalCostUsd: `${number}`
}

const modelUsageKey = ["model-usage"]

/** The remembered calls that match the filter, newest first. */
export function useCalls(filter: CallFilter) {
  return useQuery({
    queryKey: [...modelUsageKey, "calls", filter],
    queryFn: () =>
      fetchApi<Call[]>(`/api/model-usage-logs?${filterQuery(filter)}`),
  })
}

/**
 * Clears the calls that match the filter for good; pending until what is on
 * screen is refreshed. When it fails, everything stays as it is.
 */
export function useClearCalls() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (filter: ClearFilter) =>
      fetchApi<void>(`/api/model-usage-logs?${filterQuery(filter)}`, {
        method: "DELETE",
      }),
    onSuccess: () => refreshModelUsage(queryClient),
  })
}

/**
 * Rates a chat call, or clears its rating with `null`, together with the
 * identical answers to its request; pending until what is on screen is
 * refreshed. When it fails, every call keeps its rating.
 */
export function useRateCall() {
  const queryClient = useQueryClient()
  return useMutation({
    // One after the other, so the last click wins.
    scope: { id: "call-ratings" },
    mutationFn: ({ id, rating }: Pick<Call, "id" | "rating">) => {
      const address = `/api/model-usage-logs/${id}/rating`
      return rating === null
        ? fetchApi<void>(address, { method: "DELETE" })
        : fetchApi<void>(address, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rating }),
          })
    },
    onSuccess: () => refreshModelUsage(queryClient),
  })
}

/** Makes every view of the calls follow a change; done when what is on screen has. */
async function refreshModelUsage(queryClient: QueryClient): Promise<void> {
  // No other filter and no summary may show the calls as they were when opened next.
  queryClient.removeQueries({ queryKey: modelUsageKey, type: "inactive" })
  // A read still under way may answer with the calls as they were.
  await queryClient.cancelQueries({ queryKey: modelUsageKey })
  await queryClient.invalidateQueries({ queryKey: modelUsageKey })
}

/** Every model at every task it was called for, best rated first. */
export function useModelSummaries() {
  return useQuery({
    queryKey: [...modelUsageKey, "summary"],
    queryFn: () => fetchApi<ModelSummary[]>("/api/model-usage-logs/summary"),
  })
}

function filterQuery({ day, type, task }: CallFilter): URLSearchParams {
  return new URLSearchParams({
    ...(day && {
      dayStart: day.dayStart.toISOString(),
      dayEnd: day.dayEnd.toISOString(),
    }),
    ...(type && { type }),
    ...(task && { task }),
  })
}
