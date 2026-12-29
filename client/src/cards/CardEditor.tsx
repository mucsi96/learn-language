import type { Readiness } from "./api"
import type { CardForm } from "./card-forms"
import { CardHeader } from "./CardHeader"
import { canBeApproved } from "./edit-state"
import { useCardEditor } from "./useCardEditor"

/**
 * A card's heading row and the fields of its `form`, starting from `card`. The
 * changes stay here until "Update", "Remove flag", "Mark as reviewed", offered
 * while the card waits in review, or finished new pictures save them; `kind` is
 * the heading, from the saved card.
 */
export function CardEditor<
  T extends {
    sourceId: string
    id: string
    flagged: boolean
    readiness: Readiness
  },
>({ card, form, kind }: { card: T; form: CardForm<T>; kind: string }) {
  const { Fields, canSave, canApprove, toEdit } = form
  const { state, draft, change, finishPictures, approve, headerProps } =
    useCardEditor(card, canSave, toEdit)

  return (
    <>
      <CardHeader
        {...headerProps}
        kind={kind}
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
