import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useDeleteCard } from "./api"

/** Approving a card: whether it can be approved as shown, and what does it. */
type CardApproval = {
  available: boolean
  onApprove: () => void
}

/**
 * The Edit Card page's heading row: the card's kind, then "Delete card",
 * "Remove flag" for a flagged card, "Mark as reviewed" for a card that can be
 * approved here, and "Update". Without `onUpdate` the card has nothing to save,
 * so "Update" is disabled.
 */
export function CardHeader({
  sourceId,
  cardId,
  kind,
  flagged,
  onRemoveFlag,
  removingFlag = false,
  onUpdate,
  updating = false,
  approval,
}: {
  sourceId: string
  cardId: string
  kind: string
  flagged: boolean
  onRemoveFlag: () => void
  removingFlag?: boolean
  onUpdate?: () => void
  updating?: boolean
  /** Left out for a card that does not wait for approval. */
  approval?: CardApproval
}) {
  const [confirming, setConfirming] = useState(false)
  const saving = updating || removingFlag

  return (
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto font-heading text-2xl font-semibold text-strong-foreground">
        {kind}
      </h1>
      <Button variant="destructive" onClick={() => setConfirming(true)}>
        Delete card
      </Button>
      {flagged && (
        <Button variant="outline" onClick={onRemoveFlag} disabled={saving}>
          Remove flag
        </Button>
      )}
      {approval && (
        <Button
          variant="outline"
          onClick={approval.onApprove}
          disabled={!approval.available || saving}
        >
          Mark as reviewed
        </Button>
      )}
      <Button onClick={onUpdate} disabled={!onUpdate || saving}>
        Update
      </Button>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent showCloseButton={false}>
          {/* Rendered only while open, so its request starts afresh. */}
          <DeleteConfirmation sourceId={sourceId} cardId={cardId} />
        </DialogContent>
      </Dialog>
    </header>
  )
}

function DeleteConfirmation({
  sourceId,
  cardId,
}: {
  sourceId: string
  cardId: string
}) {
  const deleteCard = useDeleteCard(sourceId, cardId)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Confirmation</DialogTitle>
        <DialogDescription>
          Are you sure you want to delete this card?
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose
          render={<Button variant="outline" />}
          disabled={deleteCard.isPending}
        >
          No
        </DialogClose>
        <Button
          variant="destructive"
          onClick={() => deleteCard.mutate()}
          disabled={deleteCard.isPending}
        >
          Yes
        </Button>
      </DialogFooter>
    </>
  )
}
