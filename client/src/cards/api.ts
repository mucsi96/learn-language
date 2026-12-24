import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { fetchApi } from "@/lib/api"
import type { CardType, SimpleCard } from "./card-import"

/** How an import went: how many cards were saved and how many were not. */
export type ImportResult = { imported: number; failed: number }

const notice = {
  duration: 5000,
  action: { label: "Dismiss", onClick: () => {} },
}

/**
 * Saves the cards to the source as drafts, one request per card, so a card
 * that cannot be saved does not stop the others. It never fails as a whole:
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
      cards: SimpleCard[]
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
      queryClient.invalidateQueries({ queryKey: ["sources", sourceId] }),
  })
}
