import type { EditableCardBase } from "./api"
import type { CardForm } from "./card-forms"
import { CardHeader } from "./CardHeader"
import { canBeApproved } from "./edit-state"
import { useCardEditor } from "./useCardEditor"

/**
 * A card's heading row and the fields of its `form`, starting from `card`. The
 * changes stay here until "Update", "Remove flag", "Mark as reviewed", offered
 * while the card waits in review, or finished new pictures save them. The
 * heading is the kind of the saved card.
 */
export function CardEditor<T extends EditableCardBase>({
  card,
  form,
}: {
  card: T
  form: CardForm<T>
}) {
  const { Fields, canSave, canApprove, toEdit, heading } = form
  const { state, draft, change, finishPictures, approve, headerProps } =
    useCardEditor(card, canSave, toEdit)

  return (
    <>
      <CardHeader
        {...headerProps}
        kind={heading(card).kind}
        approval={
          card.readiness === "IN_REVIEW"
            ? {
                available: canBeApproved(state, canApprove),
                onApprove: approve,
              }
            : undefined
        }
      />
      <Fields
        draft={draft}
        onChange={change}
        onPicturesFinished={finishPictures}
        sectionLevel={2}
      />
    </>
  )
}
