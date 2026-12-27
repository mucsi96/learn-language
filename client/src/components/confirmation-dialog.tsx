import type { ReactNode } from "react"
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

/**
 * Asks the question `children` before something that cannot be taken back.
 * "Yes" calls `onConfirm` and closes at once, so whoever opens it keeps the
 * request; "No" and Escape only close.
 */
export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  children,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  children: ReactNode
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        {/* Only while open: what the question names may be gone once closed. */}
        {open && (
          <>
            <DialogHeader>
              <DialogTitle>Confirmation</DialogTitle>
              <DialogDescription>{children}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                No
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => {
                  onConfirm()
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
