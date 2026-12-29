import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { fetchEvents } from "@/lib/api"
import { notice } from "@/lib/notice"

/** How a draft's completion ended; a failed one says why. */
type CompletionEvent =
  { type: "completed"; text: string } | { type: "failed"; reason: string }

/**
 * How far a draft's completion is. A completed one is told by its `text`, what
 * the learner knows the card by.
 */
type CompletionState =
  | { state: "waiting" }
  | { state: "completed"; text: string }
  | { state: "failed"; reason: string }

export type DraftProgress = { id: string } & CompletionState

/**
 * How many drafts are completed at the same time: enough that a slow one does
 * not stop the others, and few enough to leave the page some of the six
 * connections a browser opens to one address.
 */
const cardsAtOnce = 4

/**
 * Completes drafts of the source, one request per card, so a card that cannot
 * be completed stays a draft without stopping the others. `progress` tells how
 * far each of them is, from `start` until `close`. When all are finished, the
 * learner is told how many were completed and `onDone` is called, however it
 * went. Leaving the page gives up the cards not finished yet; they stay drafts.
 */
export function useDraftCompletion(sourceId: string, onDone: () => void) {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState<DraftProgress[] | null>(null)
  const leaving = useRef<AbortController>(null)
  useEffect(() => () => leaving.current?.abort(), [])

  // A mutation per card: rate-limited requests are retried and requests that
  // fail are reported as everywhere in the app.
  const { mutateAsync: complete } = useMutation({
    mutationFn: async ({
      id,
      signal,
    }: {
      id: string
      signal: AbortSignal
    }): Promise<CompletionState> => {
      try {
        return await completeDraft(id, signal)
      } catch (error) {
        // Given up on purpose, which is no failure to report.
        if (signal.aborted) return { state: "waiting" }
        throw error
      }
    },
  })

  async function start(ids: string[]) {
    const { signal } = (leaving.current = new AbortController())
    setProgress(ids.map((id) => ({ id, state: "waiting" })))
    let completed = 0
    const waiting = ids.values()
    async function completeWaiting() {
      for (const id of waiting) {
        if (signal.aborted) return
        const outcome = await complete({ id, signal }).catch(
          (error: Error): CompletionState => ({
            state: "failed",
            reason: error.message,
          })
        )
        if (outcome.state === "completed") completed += 1
        setProgress(
          (progress) =>
            progress?.map((draft) =>
              draft.id === id ? { id, ...outcome } : draft
            ) ?? null
        )
      }
    }
    await Promise.all(Array.from({ length: cardsAtOnce }, completeWaiting))

    if (completed > 0) toast.success(`${completed} card(s) completed`, notice)
    // Not after the refresh: by then the dialog may be closed and other cards selected.
    onDone()
    // Their content may have changed.
    queryClient.removeQueries({ queryKey: ["card", sourceId] })
    await Promise.all([
      // Completed cards are no longer listed as drafts.
      queryClient.invalidateQueries({ queryKey: ["cards", sourceId] }),
      // The Sources page and the source's own page count its cards.
      queryClient.invalidateQueries({ queryKey: ["sources"] }),
      // Completed cards may be studied and counted as due.
      queryClient.invalidateQueries({ queryKey: ["study"] }),
    ])
  }

  return { progress, start, close: () => setProgress(null) }
}

/** Has the draft completed. Resolves to how that ended. */
async function completeDraft(
  id: string,
  signal: AbortSignal
): Promise<CompletionState> {
  const events = fetchEvents<CompletionEvent>("/api/cards/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
    signal,
  })
  for await (const event of events) {
    return event.type === "completed"
      ? { state: "completed", text: event.text }
      : { state: "failed", reason: event.reason }
  }
  throw new Error("The connection was lost")
}
