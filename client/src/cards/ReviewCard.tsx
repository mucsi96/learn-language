import { useEffect, useEffectEvent, useId, useRef, useState } from "react"
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  useApproveCard,
  useDeleteReviewCard,
  useUpdateCard,
  type EditableCardBase,
} from "./api"
import type { CardForm } from "./card-forms"
import { canBeApproved, hasChanges, lastSaved } from "./edit-state"
import { useCardDraft } from "./useCardDraft"
import { useScrolledPast } from "./useScrolledPast"

/**
 * A card on the Cards In Review page: its text and kind as last saved, "Mark as
 * reviewed", "Save card", "Delete card" and the fields of its `form`. The
 * changes start from `card` and stay here, new pictures included, until one of
 * the first two buttons saves them, or scrolling past the card, which approves
 * it if it can be approved. Once `card` is a reviewed one, it stays,
 * highlighted and marked "Reviewed", and can still be changed, saved and
 * deleted, but only with the buttons.
 */
export function ReviewCard<T extends EditableCardBase>({
  card,
  form,
}: {
  card: T
  form: CardForm<T>
}) {
  const { Fields, canSave, canApprove, toEdit, heading } = form
  const headingId = useId()
  const articleRef = useRef<HTMLElement>(null)
  const { state, change, markSaved } = useCardDraft(card, canSave)
  const update = useUpdateCard(card.sourceId, card.id)
  const approval = useApproveCard(
    card.sourceId,
    card.id,
    "Card marked as reviewed"
  )
  const deletion = useDeleteReviewCard(card.sourceId, card.id)
  const [confirming, setConfirming] = useState(false)
  // Whether the card was scrolled past and that is still to be acted on.
  const passedRef = useRef(false)
  const approved = card.readiness === "REVIEWED"
  // The request ends a moment before `card` tells that it is reviewed.
  const approving = approval.isPending || (approval.isSuccess && !approved)
  // A card about to be deleted can no longer be saved either.
  const busy = update.isPending || approving || deletion.isPending
  const approvable = canBeApproved(state, canApprove)
  const { text, kind } = heading(lastSaved(state))

  function save() {
    const sent = state.saveable
    update.mutate(toEdit(sent), { onSuccess: () => markSaved(sent) })
  }

  function approve() {
    const sent = state.saveable
    approval.mutate(toEdit(sent), { onSuccess: () => markSaved(sent) })
  }

  // Waits for the end of a running request, whose outcome decides what is left to do.
  function actOnPassing() {
    if (busy || !passedRef.current) return
    passedRef.current = false
    if (approved) return
    if (approvable) approve()
    else if (hasChanges(state)) save()
  }
  useScrolledPast(articleRef, () => {
    passedRef.current = true
    actOnPassing()
  })
  const onRequestEnd = useEffectEvent(actOnPassing)
  useEffect(() => {
    if (!busy) onRequestEnd()
  }, [busy])

  return (
    <article
      ref={articleRef}
      aria-labelledby={headingId}
      className={cn(
        "flex min-w-0 flex-col gap-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-6",
        approved && "border-success-soft"
      )}
    >
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h2
            id={headingId}
            className="min-w-0 font-heading text-xl font-semibold wrap-break-word whitespace-pre-wrap text-strong-foreground"
          >
            {text}
          </h2>
          <p className="text-sm text-muted-foreground">{kind}</p>
        </div>
        {approved ? (
          <p className="flex items-center gap-1.5 text-sm font-medium text-success-soft">
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              strokeWidth={2}
              aria-hidden
              className="size-5"
            />
            Reviewed
          </p>
        ) : (
          <Button onClick={approve} disabled={!approvable || busy}>
            Mark as reviewed
          </Button>
        )}
        <Button
          variant="outline"
          onClick={save}
          disabled={!hasChanges(state) || busy}
        >
          Save card
        </Button>
        <Button
          variant="destructive"
          onClick={() => setConfirming(true)}
          disabled={deletion.isPending}
        >
          Delete card
        </Button>
      </header>
      <Fields draft={state.draft} onChange={change} sectionLevel={3} />
      <ConfirmationDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => deletion.mutate()}
      >
        Are you sure you want to delete this card?
      </ConfirmationDialog>
    </article>
  )
}
