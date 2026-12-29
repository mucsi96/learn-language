import { useEffect, useEffectEvent, useReducer } from "react"
import {
  useApproveCard,
  useRemoveFlag,
  useUpdateCard,
  type CardEdit,
} from "./api"
import * as editing from "./edit-state"

/** What the page shows next: a new draft, or how to get it from the current one. */
type Change<T> = T | ((draft: T) => T)

type EditorAction<T> =
  | { type: "change"; change: Change<T> }
  | { type: "finishPictures" }
  | { type: "startDueSave" }
  | { type: "saved"; card: T }

function draftAfter<T>(draft: T, change: Change<T>): T {
  return change instanceof Function ? change(draft) : change
}

/**
 * Edits `card` on the page: `draft` is what the page shows and `change`
 * replaces it, or works out the next one from it. "Update" (through
 * `headerProps`, for `CardHeader`) saves `toEdit` of the last draft for which
 * `canSave` held, or of the card as opened, unless that version is already
 * saved. "Remove flag" clears the card's flag and saves with it the version
 * "Update" would save, if any. `finishPictures` saves as "Update" does, with
 * everything changed on the page so far. `approve` approves the card with the
 * version "Update" would save, also when that one is already saved; `state`
 * tells whether it can be.
 */
export function useCardEditor<
  T extends { sourceId: string; id: string; flagged: boolean },
>(card: T, canSave: (draft: T) => boolean, toEdit: (draft: T) => CardEdit) {
  const [state, dispatch] = useReducer(
    (state: editing.EditState<T>, action: EditorAction<T>) => {
      switch (action.type) {
        case "change":
          return editing.change(
            state,
            draftAfter(state.draft, action.change),
            canSave
          )
        case "finishPictures":
          return editing.finishPictures(state)
        case "startDueSave":
          return editing.startDueSave(state)
        case "saved":
          return editing.markSaved(state, action.card)
      }
    },
    card,
    editing.startEditing
  )
  const update = useUpdateCard(card.sourceId, card.id)
  const removeFlag = useRemoveFlag(card.sourceId, card.id)
  const approval = useApproveCard(card.sourceId, card.id)

  function save() {
    if (!editing.needsSaving(state)) return
    const sent = state.saveable
    update.mutate(toEdit(sent), {
      onSuccess: () => dispatch({ type: "saved", card: sent }),
    })
  }

  const saveWhatIsDue = useEffectEvent(() => {
    dispatch({ type: "startDueSave" })
    save()
  })
  useEffect(() => {
    if (state.saveDue) saveWhatIsDue()
  }, [state.saveDue])

  function unflag() {
    const sent = editing.needsSaving(state) ? state.saveable : undefined
    removeFlag.mutate(sent && toEdit(sent), {
      onSuccess: () => {
        if (sent) dispatch({ type: "saved", card: sent })
      },
    })
  }

  function approve() {
    const sent = state.saveable
    approval.mutate(toEdit(sent), {
      onSuccess: () => dispatch({ type: "saved", card: sent }),
    })
  }

  return {
    state,
    draft: state.draft,
    change: (change: Change<T>) => dispatch({ type: "change", change }),
    finishPictures: () => dispatch({ type: "finishPictures" }),
    approve,
    headerProps: {
      sourceId: card.sourceId,
      cardId: card.id,
      flagged: card.flagged,
      onRemoveFlag: unflag,
      removingFlag: removeFlag.isPending,
      onUpdate: save,
      // Approving saves the card too.
      updating: update.isPending || approval.isPending,
    },
  }
}
