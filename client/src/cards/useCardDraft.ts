import { useReducer } from "react"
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
 * Keeps the changes made to `card` on the page: `state` holds the draft the
 * page shows and the version that can be saved, the last draft for which
 * `canSave` held. `change` replaces the draft, or works out the next one from
 * it, and `markSaved` tells that a version has been saved. `finishPictures`
 * makes a save due, and `startDueSave` tells that it has begun.
 */
export function useCardDraft<T>(card: T, canSave: (draft: T) => boolean) {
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

  return {
    state,
    change: (change: Change<T>) => dispatch({ type: "change", change }),
    finishPictures: () => dispatch({ type: "finishPictures" }),
    startDueSave: () => dispatch({ type: "startDueSave" }),
    markSaved: (card: T) => dispatch({ type: "saved", card }),
  }
}
