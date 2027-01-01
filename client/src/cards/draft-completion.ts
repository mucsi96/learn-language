import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { fetchEvents } from "@/lib/api"
import { refreshBillingIssues } from "@/provider-billing/api"

/** What the models are asked for while the learner waits. */
export type CompletionStep =
  | "WORD_TYPE"
  | "GENDER"
  | "TRANSLATIONS"
  | "HUNGARIAN"
  | "ENGLISH"
  | "SPEAKERS"
  | "IMAGES"

/**
 * What the server tells about a draft's completion: the steps as they begin,
 * also how many pictures are being drawn or wait for their image model to be
 * asked, whenever that changes, then how it ended. A failed one says why.
 */
type CompletionEvent =
  | {
      type: "progress"
      text: string
      step: CompletionStep
      activeImages: number
      waitingImages: number
    }
  | { type: "completed"; text: string }
  | { type: "failed"; reason: string }

/** How a draft's completion ended. */
type CompletionOutcome =
  { state: "completed"; text: string } | { state: "failed"; reason: string }

/**
 * How far a draft's completion is. Its `text` is what the learner knows the
 * card by, `activeImages` how many of its pictures are being drawn, and
 * `waitingImages` how many wait for their image model to be asked.
 */
type CompletionState =
  | { state: "waiting" }
  | {
      state: "working"
      text: string
      step: CompletionStep
      activeImages: number
      waitingImages: number
    }
  | CompletionOutcome

/** A draft to complete, and what the learner knows it by until a model is asked about it. */
type DraftToComplete = { id: string; name: string }

export type DraftProgress = DraftToComplete & CompletionState

/**
 * How many drafts are completed at the same time: enough that a slow one does
 * not stop the others, and few enough to leave the page some of the six
 * connections a browser opens to one address.
 */
const cardsAtOnce = 4

/**
 * Completes drafts of the source, one request per card, so a card that cannot
 * be completed stays a draft without stopping the others. `progress` tells how
 * far each of them is, from `start` until `close`. When all are finished,
 * `onDone` is called with how many were completed, however it went. Leaving the
 * page gives up the cards not finished yet; they stay drafts.
 *
 * With `add`, `start` has the drafts added first. It resolves to why some were
 * not, by their identifier, and these are not completed. Leaving the page does
 * not give it up.
 */
export function useDraftCompletion(
  sourceId: string,
  onDone: (completed: number) => void
) {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState<DraftProgress[] | null>(null)
  const leaving = useRef<AbortController>(null)
  useEffect(() => () => leaving.current?.abort(), [])

  function show(id: string, state: CompletionState) {
    setProgress(
      (progress) =>
        progress?.map((draft) =>
          draft.id === id ? { id, name: draft.name, ...state } : draft
        ) ?? null
    )
  }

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
        return await completeDraft(id, signal, (state) => show(id, state))
      } catch (error) {
        // Given up on purpose, which is no failure to report.
        if (signal.aborted) return { state: "waiting" }
        throw error
      }
    },
  })

  async function start(
    drafts: DraftToComplete[],
    add?: () => Promise<ReadonlyMap<string, string>>
  ) {
    const { signal } = (leaving.current = new AbortController())
    setProgress(drafts.map((draft) => ({ ...draft, state: "waiting" })))
    const notAdded = await add?.().catch(
      (error: Error) => new Map(drafts.map(({ id }) => [id, error.message]))
    )
    notAdded?.forEach((reason, id) => show(id, { state: "failed", reason }))
    let completed = 0
    const waiting = drafts.filter(({ id }) => !notAdded?.has(id)).values()
    async function completeWaiting() {
      for (const { id } of waiting) {
        if (signal.aborted) return
        const outcome = await complete({ id, signal }).catch(
          (error: Error): CompletionState => ({
            state: "failed",
            reason: error.message,
          })
        )
        if (outcome.state === "completed") completed += 1
        show(id, outcome)
        // However it ended: another model may have taken over, or a picture be missing.
        void refreshBillingIssues(queryClient)
      }
    }
    await Promise.all(Array.from({ length: cardsAtOnce }, completeWaiting))

    // Not after the refresh: by then the dialog may be closed and other cards selected.
    onDone(completed)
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

/**
 * Has the draft completed. Calls `onStep` with each step as it begins and as
 * it goes on, and resolves to how the completion ended.
 */
async function completeDraft(
  id: string,
  signal: AbortSignal,
  onStep: (state: CompletionState) => void
): Promise<CompletionOutcome> {
  const events = fetchEvents<CompletionEvent>(
    `/api/cards/complete?${new URLSearchParams({ id })}`,
    { method: "POST", signal }
  )
  for await (const event of events) {
    switch (event.type) {
      case "progress":
        onStep({
          state: "working",
          text: event.text,
          step: event.step,
          activeImages: event.activeImages,
          waitingImages: event.waitingImages,
        })
        break
      case "completed":
        return { state: "completed", text: event.text }
      case "failed":
        return { state: "failed", reason: event.reason }
    }
  }
  throw new Error("The connection was lost")
}
