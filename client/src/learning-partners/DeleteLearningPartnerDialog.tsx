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
import type { LearningPartner } from "./api"

/**
 * Asks before deleting `partner` (none: closed). "Yes" hands its id to
 * `onDelete` and closes at once; a failure is reported by the app's
 * notification.
 */
export function DeleteLearningPartnerDialog({
  partner,
  onClose,
  onDelete,
}: {
  partner: LearningPartner | null
  onClose: () => void
  onDelete: (id: number) => void
}) {
  return (
    <Dialog
      open={partner !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        {partner !== null && (
          <>
            <DialogHeader>
              <DialogTitle>Confirmation</DialogTitle>
              <DialogDescription>
                Delete learning partner "{partner.name}"?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                No
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => {
                  onDelete(partner.id)
                  onClose()
                }}
              >
                Yes
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
