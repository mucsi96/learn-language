import { useState } from "react"
import { cn } from "cn"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import { useChangeCards, useCompleteCards, type CardSummary } from "./api"

/**
 * What the learner can do with the selected cards. The buttons stay at the top
 * of the screen while the table scrolls below them. `onDone` is called when the
 * selection is to be cleared: after the cards were changed, not after a failure,
 * and after a completion however it went.
 */
export function SelectionActions({
  sourceId,
  cards,
  onDone,
}: {
  sourceId: string
  cards: CardSummary[]
  onDone: () => void
}) {
  const change = useChangeCards(sourceId)
  const complete = useCompleteCards(sourceId)
  // As they were when asked: a list refreshed behind the question changes
  // neither what it says nor what "Yes" does.
  const [toDelete, setToDelete] = useState<string[] | null>(null)

  const ids = cards.map((card) => card.id)
  const drafts = cards
    .filter((card) => card.readiness === "DRAFT")
    .map((card) => card.id)
  const busy = change.isPending || complete.isPending

  return (
    // As high as its buttons even without any, two lines of them on a phone, so
    // selecting a card never moves the table. Only sticky with buttons, since
    // an empty row would catch clicks on the table.
    <div
      className={cn(
        "-my-2 flex min-h-26 flex-wrap content-start items-center gap-2 py-2 sm:min-h-14",
        cards.length > 0 &&
          "sticky top-[env(safe-area-inset-top)] z-10 bg-background"
      )}
    >
      {cards.length > 0 && (
        <Button
          variant="destructive"
          disabled={busy}
          onClick={() => setToDelete(ids)}
        >
          Delete {cards.length}
        </Button>
      )}
      {cards.length > 0 && drafts.length === 0 && (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() =>
            change.mutate({ action: "mark-known", ids }, { onSuccess: onDone })
          }
        >
          Mark {cards.length} as known
        </Button>
      )}
      {drafts.length > 0 && (
        <Button
          aria-label="Complete draft cards"
          disabled={busy}
          onClick={() => complete.mutate(drafts, { onSettled: onDone })}
        >
          Complete {cards.length} cards
        </Button>
      )}
      <ConfirmationDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) {
            change.mutate(
              { action: "delete", ids: toDelete },
              { onSuccess: onDone }
            )
          }
        }}
      >
        Are you sure you want to delete {toDelete?.length} card(s)?
      </ConfirmationDialog>
    </div>
  )
}
