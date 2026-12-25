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
import type { Source } from "./api"

/**
 * Asks before deleting `source` (none: closed). "Yes" hands it to `onDelete`
 * and closes at once; a failure is reported by the app's notification.
 */
export function DeleteSourceDialog({
  source,
  onClose,
  onDelete,
}: {
  source: Source | null
  onClose: () => void
  onDelete: (id: string) => void
}) {
  return (
    <Dialog
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        {source !== null && (
          <>
            <DialogHeader>
              <DialogTitle>Confirmation</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{source.name}"? All associated
                cards will also be deleted. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                No
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => {
                  onDelete(source.id)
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
