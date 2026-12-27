import { ConfirmationDialog } from "@/components/confirmation-dialog"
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
    <ConfirmationDialog
      open={partner !== null}
      onClose={onClose}
      onConfirm={() => partner && onDelete(partner.id)}
    >
      Delete learning partner "{partner?.name}"?
    </ConfirmationDialog>
  )
}
