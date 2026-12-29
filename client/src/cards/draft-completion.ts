import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { fetchEvents } from "@/lib/api"
import { notice } from "@/lib/notice"

/** How a draft's completion ended; a failed one says why. */
type CompletionEvent =
  { type: "completed"; text: string } | { type: "failed"; reason: string }

/**
 * How many drafts are completed at the same time: enough that a slow one does
 * not stop the others, and few enough to leave the page some of the six
 * connections a browser opens to one address.
 */
const cardsAtOnce = 4

/**
 * Completes drafts of the source, one request per card, so a card that cannot
 * be completed stays a draft without stopping the others. When all are
 * finished, the learner is told how many were completed and `onDone` is called,
 * however it went. Leaving the page gives up the cards not finished yet; they
 * stay drafts.
 */
export function useDraftCompletion(sourceId: string, onDone: () => void) {
  const queryClient = useQueryClient()
  const [isPending, setPending] = useState(false)
  const leaving = useRef<AbortController>(null)
  useEffect(() => () => leaving.current?.abort(), [])

  // A mutation per card: rate-limited requests are retried and requests that
  // fail are reported as everywhere in the app.
  const { mutateAsync: complete } = useMutation({
    mutationFn: async ({ id, signal }: { id: string; signal: AbortSignal }) => {
      try {
        return await completeDraft(id, signal)
      } catch (error) {
        // Given up on purpose, which is no failure to report.
        if (signal.aborted) return false
        throw error
      }
    },
  })

  async function start(ids: string[]) {
    const { signal } = (leaving.current = new AbortController())
    setPending(true)
    let completed = 0
    const waiting = ids.values()
    async function completeWaiting() {
      for (const id of waiting) {
        if (signal.aborted) return
        // A failed request has been reported by the query client.
        if (await complete({ id, signal }).catch(() => false)) completed += 1
      }
    }
    await Promise.all(Array.from({ length: cardsAtOnce }, completeWaiting))

    if (completed > 0) toast.success(`${completed} card(s) completed`, notice)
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
    setPending(false)
    onDone()
  }

  return { start, isPending }
}

/** Has the draft completed. Resolves to whether it was. */
async function completeDraft(
  id: string,
  signal: AbortSignal
): Promise<boolean> {
  const events = fetchEvents<CompletionEvent>("/api/cards/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
    signal,
  })
  for await (const event of events) return event.type === "completed"
  throw new Error("The connection was lost")
}
