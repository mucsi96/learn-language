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

/**
 * The Edit Card page's heading row: the card's kind, then "Delete card" and
 * "Update". Without `onUpdate` the card has nothing to save, so "Update" is
 * disabled.
 */
export function CardHeader({
  sourceId,
  cardId,
  kind,
  onUpdate,
  updating = false,
}: {
  sourceId: string
  cardId: string
  kind: string
  onUpdate?: () => void
  updating?: boolean
}) {
  const [confirming, setConfirming] = useState(false)

  return (
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto font-heading text-2xl font-semibold text-strong-foreground">
        {kind}
      </h1>
      <Button variant="destructive" onClick={() => setConfirming(true)}>
        Delete card
      </Button>
      <Button onClick={onUpdate} disabled={!onUpdate || updating}>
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
