import { useReducer } from "react"
import { useRemoveFlag, useUpdateCard, type CardEdit } from "./api"
import * as editing from "./edit-state"

type EditorAction<T> = { type: "change"; draft: T } | { type: "saved"; card: T }

/**
 * Edits `card` on the page: `draft` is what the page shows and `change`
 * replaces it. "Update" (through `headerProps`, for `CardHeader`) saves
 * `toEdit` of the last draft for which `canSave` held, or of the card as
 * opened, unless that version is already saved. "Remove flag" clears the
 * card's flag and saves with it the version "Update" would save, if any.
 */
export function useCardEditor<
  T extends { sourceId: string; id: string; flagged: boolean },
>(
  card: T,
  canSave: (draft: T) => boolean,
  toEdit: (draft: T) => CardEdit
) {
  const [state, dispatch] = useReducer(
    (state: editing.EditState<T>, action: EditorAction<T>) =>
      action.type === "change"
        ? editing.change(state, action.draft, canSave)
        : editing.markSaved(state, action.card),
    card,
    editing.startEditing
  )
  const update = useUpdateCard(card.sourceId, card.id)
  const removeFlag = useRemoveFlag(card.sourceId, card.id)

  function save() {
    if (!editing.needsSaving(state)) return
    const sent = state.saveable
    update.mutate(toEdit(sent), {
      onSuccess: () => dispatch({ type: "saved", card: sent }),
    })
  }

  function unflag() {
    const sent = editing.needsSaving(state) ? state.saveable : undefined
    removeFlag.mutate(sent && toEdit(sent), {
      onSuccess: () => {
        if (sent) dispatch({ type: "saved", card: sent })
      },
    })
  }

  return {
    draft: state.draft,
    change: (draft: T) => dispatch({ type: "change", draft }),
    headerProps: {
      sourceId: card.sourceId,
      cardId: card.id,
      flagged: card.flagged,
      onRemoveFlag: unflag,
      removingFlag: removeFlag.isPending,
      onUpdate: save,
      updating: update.isPending,
    },
  }
}
