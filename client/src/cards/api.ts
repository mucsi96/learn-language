import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { fetchApi } from "@/lib/api"
import type { CardEntry, CardType } from "./card-import"

/** Where a card is in its learning. */
export type CardState = "NEW" | "LEARNING" | "REVIEW" | "RELEARNING"

/** The learning states, in the order the Cards page offers them as filters. */
export const cardStates: readonly CardState[] = [
  "NEW",
  "LEARNING",
  "REVIEW",
  "RELEARNING",
]

/** A card as the Cards page lists it. */
export type CardSummary = {
  id: string
  readiness: "READY" | "DRAFT"
  state: CardState
  reps: number
}

/** Which of a source's cards the Cards page shows: those ready to study, or the drafts. */
export type CardView = "ready" | "draft"

/**
 * The source's cards of the view, earliest due first. The identifier goes in
 * the query, so an empty one is looked up like any other.
 */
export function useCards(sourceId: string, view: CardView) {
  return useQuery({
    queryKey: ["cards", sourceId, view],
    queryFn: () =>
      fetchApi<CardSummary[]>(
        `/api/cards?sourceId=${encodeURIComponent(sourceId)}&readiness=${view.toUpperCase()}`
      ),
  })
}

/** The address of a source's Cards page, showing the view. */
export function cardsPagePath(
  sourceId: string,
  view: CardView = "ready"
): string {
  const path = `/sources/${encodeURIComponent(sourceId)}/cards`
  return view === "draft" ? `${path}?readiness=draft` : path
}

/** How an import went: how many cards were saved and how many were not. */
export type ImportResult = { imported: number; failed: number }

const notice = {
  duration: 5000,
  action: { label: "Dismiss", onClick: () => {} },
}

/**
 * Saves the cards to the source as drafts, one request per card, so a card
 * that cannot be saved does not stop the others. A card whose id the source
 * already has for that card type gets the new content and keeps its readiness
 * and learning history; an id of another source's or type's card fails. It
 * never fails as a whole:
 * the result says how many cards failed, and the learner is told so.
 */
export function useImportCards(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      type,
      cards,
    }: {
      type: CardType
      cards: CardEntry[]
    }): Promise<ImportResult> => {
      let failed = 0
      for (const card of cards) {
        // A card's own "sourceId" or "type" is not one of its fields, and the
        // request's would replace it, so such a card fails instead.
        if ("sourceId" in card || "type" in card) {
          failed += 1
          continue
        }
        try {
          await fetchApi("/api/cards", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sourceId, type, ...card }),
          })
        } catch {
          failed += 1
        }
      }
      return { imported: cards.length - failed, failed }
    },
    onSuccess: ({ imported, failed }) => {
      const total = imported + failed
      if (failed) {
        toast.error(`Failed to import ${failed} of ${total} cards`, notice)
      } else {
        toast.success(`Imported ${total} cards as drafts`, notice)
      }
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["sources", sourceId] }),
        // Imported cards are drafts, so a cached draft view would miss them.
        queryClient.invalidateQueries({ queryKey: ["cards", sourceId] }),
      ]),
  })
}

/**
 * Makes the selected drafts ready to study, one request per card, so a card
 * that cannot be completed (deleted meanwhile, or the request failed) stays a
 * draft without stopping the others. Resolves to how many were completed.
 */
export function useCompleteCards(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (ids: string[]): Promise<number> => {
      let completed = 0
      for (const id of ids) {
        try {
          await fetchApi("/api/cards/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
          })
          completed += 1
        } catch {
          // The card stays a draft and the refreshed draft view still lists it.
        }
      }
      return completed
    },
    onSuccess: (completed) => {
      if (completed > 0) toast.success(`${completed} card(s) completed`, notice)
    },
    onSettled: () =>
      Promise.all([
        // Completed cards move from the draft view to the default view.
        queryClient.invalidateQueries({ queryKey: ["cards", sourceId] }),
        // The source's card count counts cards ready to study.
        queryClient.invalidateQueries({ queryKey: ["sources", sourceId] }),
      ]),
  })
}
