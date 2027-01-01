import { useState } from "react"
import { cn } from "cn"
import { toast } from "sonner"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import { notice } from "@/lib/notice"
import { useChangeCards, type CardSummary } from "./api"
import { CompletionDialog } from "./CompletionDialog"
import { useDraftCompletion } from "./draft-completion"

/** The question asked before each action on `count` cards that cannot be taken back. */
const questionTexts = {
  delete: (count: number) =>
    `Are you sure you want to delete ${count} card(s)?`,
  "delete-audio": (count: number) =>
    `Are you sure you want to delete audio for ${count} card(s)?`,
  "move-to-draft": (count: number) =>
    `Are you sure you want to move ${count} card(s) back to draft?`,
}

/** What "Yes" does to which cards. */
type Question = { action: keyof typeof questionTexts; ids: string[] }

/**
 * What the learner can do with the selected cards. The buttons stay at the top
 * of the screen while the table scrolls below them. `onDone` is called when the
 * selection is to be cleared: after the cards were changed, not after a failure,
 * and after a completion however it went. `cards` are in the table's order.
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
  const completion = useDraftCompletion(sourceId, (completed) => {
    if (completed > 0) toast.success(`${completed} card(s) completed`, notice)
    onDone()
  })
  // As they were when asked: a list refreshed behind the question changes
  // neither what it says nor what "Yes" does.
  const [question, setQuestion] = useState<Question | null>(null)

  const ids = cards.map((card) => card.id)
  const drafts = cards
    .filter((card) => card.readiness === "DRAFT")
    .map(({ id }) => ({ id, name: id }))
  const busy = change.isPending || completion.progress !== null

  return (
    // As high as its buttons even without any, two lines of them below `md`, so
    // selecting a card never moves the table. Narrower buttons keep it at two
    // lines on a phone with hundreds of cards selected. Only sticky with
    // buttons, since an empty row would catch clicks on the table.
    <div
      className={cn(
        "-my-2 flex min-h-26 flex-wrap content-start items-center gap-2 py-2 max-md:*:px-3 md:min-h-14",
        cards.length > 0 &&
          "sticky top-[env(safe-area-inset-top)] z-10 bg-background"
      )}
    >
      {cards.length > 0 && (
        <Button
          variant="destructive"
          disabled={busy}
          onClick={() => setQuestion({ action: "delete", ids })}
        >
          Delete {cards.length}
        </Button>
      )}
      {cards.length > 0 && drafts.length === 0 && (
        <>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setQuestion({ action: "delete-audio", ids })}
          >
            Delete audio {cards.length}
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() =>
              change.mutate(
                { action: "mark-known", ids },
                { onSuccess: onDone }
              )
            }
          >
            Mark {cards.length} as known
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setQuestion({ action: "move-to-draft", ids })}
          >
            Move {cards.length} to draft
          </Button>
        </>
      )}
      {drafts.length > 0 && (
        <Button
          aria-label="Complete draft cards"
          disabled={busy}
          onClick={() => completion.start(drafts)}
        >
          Complete {cards.length} cards
        </Button>
      )}
      <ConfirmationDialog
        open={question !== null}
        onClose={() => setQuestion(null)}
        onConfirm={() => {
          if (question) change.mutate(question, { onSuccess: onDone })
        }}
      >
        {question && questionTexts[question.action](question.ids.length)}
      </ConfirmationDialog>
      {completion.progress && (
        <CompletionDialog
          progress={completion.progress}
          onClose={completion.close}
        />
      )}
    </div>
  )
}
