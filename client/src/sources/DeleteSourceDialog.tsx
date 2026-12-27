import { ConfirmationDialog } from "@/components/confirmation-dialog"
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
    <ConfirmationDialog
      open={source !== null}
      onClose={onClose}
      onConfirm={() => source && onDelete(source.id)}
    >
      Are you sure you want to delete "{source?.name}"? All associated cards
      will also be deleted. This action cannot be undone.
    </ConfirmationDialog>
  )
}
