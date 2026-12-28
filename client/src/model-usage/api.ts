import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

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
}

/** Every remembered call, newest first. */
export function useCalls() {
  return useQuery({
    queryKey: ["model-usage", "calls"],
    queryFn: () => fetchApi<Call[]>("/api/model-usage-logs"),
  })
}
