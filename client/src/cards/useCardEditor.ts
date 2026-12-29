import { useEffect, useEffectEvent } from "react"
import {
  useApproveCard,
  useRemoveFlag,
  useUpdateCard,
  type CardEdit,
} from "./api"
import { needsSaving } from "./edit-state"
import { useCardDraft } from "./useCardDraft"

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
  const { state, change, finishPictures, startDueSave, markSaved } =
    useCardDraft(card, canSave)
  const update = useUpdateCard(
    card.sourceId,
    card.id,
    "Card updated successfully"
  )
  const removeFlag = useRemoveFlag(card.sourceId, card.id)
  const approval = useApproveCard(
    card.sourceId,
    card.id,
    "Card marked as reviewed successfully"
  )

  function save() {
    if (!needsSaving(state)) return
    const sent = state.saveable
    update.mutate(toEdit(sent), {
      onSuccess: () => markSaved(sent),
    })
  }

  const saveWhatIsDue = useEffectEvent(() => {
    startDueSave()
    save()
  })
  useEffect(() => {
    if (state.saveDue) saveWhatIsDue()
  }, [state.saveDue])

  function unflag() {
    const sent = needsSaving(state) ? state.saveable : undefined
    removeFlag.mutate(sent && toEdit(sent), {
      onSuccess: () => {
        if (sent) markSaved(sent)
      },
    })
  }

  function approve() {
    const sent = state.saveable
    approval.mutate(toEdit(sent), {
      onSuccess: () => markSaved(sent),
    })
  }

  return {
    state,
    draft: state.draft,
    change,
    finishPictures,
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
