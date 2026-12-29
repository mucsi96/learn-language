import { useQuery } from "@tanstack/react-query"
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
}

/** Which calls are meant: those that match everything that is not `null`. */
export type CallFilter = {
  /** From the start of the day up to, but not including, its end. */
  day: { dayStart: Date; dayEnd: Date } | null
  type: CallType | null
  task: Task | null
}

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

/** The remembered calls that match the filter, newest first. */
export function useCalls(filter: CallFilter) {
  return useQuery({
    queryKey: ["model-usage", "calls", filter],
    queryFn: () =>
      fetchApi<Call[]>(`/api/model-usage-logs?${filterQuery(filter)}`),
  })
}

/** Every model at every task it was called for, best rated first. */
export function useModelSummaries() {
  return useQuery({
    queryKey: ["model-usage", "summary"],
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
