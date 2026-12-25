import { useReducer } from "react"
import { useUpdateCard, type CardEdit } from "./api"
import * as editing from "./edit-state"

/**
 * Edits `card` on the page: `draft` is what the page shows and `change`
 * replaces it. "Update" (through `headerProps`, for `CardHeader`) saves
 * `toEdit` of the last draft for which `canSave` held, or of the card as
 * opened.
 */
export function useCardEditor<T extends { sourceId: string; id: string }>(
  card: T,
  canSave: (draft: T) => boolean,
  toEdit: (draft: T) => CardEdit
) {
  const [{ draft, saveable }, change] = useReducer(
    (state: editing.EditState<T>, draft: T) =>
      editing.change(state, draft, canSave),
    card,
    editing.startEditing
  )
  const update = useUpdateCard(card.sourceId, card.id)

  return {
    draft,
    change,
    headerProps: {
      sourceId: card.sourceId,
      cardId: card.id,
      onUpdate: () => update.mutate(toEdit(saveable)),
      updating: update.isPending,
    },
  }
}
