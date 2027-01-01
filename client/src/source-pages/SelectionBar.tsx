import { useId } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { ImageRoom } from "./useImageRoom"

/**
 * What can be done with the selected areas, or else with the new words that
 * cards can be created for now, and whether words are being found, at the
 * bottom right of the screen however far the page is scrolled. It takes as much
 * room where it is placed, so the end of the page can be scrolled clear of it.
 * Nothing is shown when there is none of these. Without `room` for the pictures
 * of the new words, their cards cannot be created and a text says why. Neither
 * can they while the page `isChecking` new words for duplicates, which is shown
 * instead. Unless the learner `canConfirm` the areas, that button is unavailable,
 * and while the source `needsCardType` a text says why.
 */
export function SelectionBar({
  selectedCount,
  canConfirm,
  needsCardType,
  newWordCount,
  room,
  isFinding,
  isChecking,
  onCancel,
  onConfirm,
  onCreate,
}: {
  selectedCount: number
  canConfirm: boolean
  needsCardType: boolean
  newWordCount: number
  room: ImageRoom
  isFinding: boolean
  isChecking: boolean
  onCancel: () => void
  onConfirm: () => void
  onCreate: () => void
}) {
  const shortageId = useId()
  const typeMissingId = useId()
  if (selectedCount === 0 && newWordCount === 0 && !isFinding && !isChecking)
    return null
  const offersCreating = selectedCount === 0 && (newWordCount > 0 || isChecking)
  const shortage = offersCreating && !isChecking ? room.shortage : undefined
  return (
    // On a phone the text and each of the buttons may need a line of their own.
    <div className="h-32 sm:h-20">
      <div className="fixed right-[calc(env(safe-area-inset-right)+--spacing(4))] bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] z-10 flex max-w-[calc(100%-2rem)] flex-wrap items-center justify-end gap-3 rounded-lg bg-card p-3 shadow-overlay">
        {/* First, so that on a phone the indicator fits beside the button. */}
        {shortage && (
          <p id={shortageId} className="text-sm text-muted-foreground">
            Daily image limit reached ({shortage.calls}/{shortage.limit} used,{" "}
            {shortage.needed} needed)
          </p>
        )}
        {selectedCount > 0 && needsCardType && (
          <p id={typeMissingId} className="text-sm text-muted-foreground">
            Select a card type first
          </p>
        )}
        {isFinding && (
          <Spinner aria-label="Loading regions" className="size-6" />
        )}
        {isChecking && (
          <Spinner aria-label="Checking duplicates" className="size-6" />
        )}
        {selectedCount > 0 && (
          <>
            <Button variant="outline" onClick={onCancel}>
              Cancel selection
            </Button>
            <Button
              disabled={!canConfirm}
              // So that keyboard and screen reader users can learn why.
              focusableWhenDisabled
              className="aria-disabled:opacity-50"
              aria-describedby={needsCardType ? typeMissingId : undefined}
              onClick={onConfirm}
            >
              Confirm selection ({selectedCount})
            </Button>
          </>
        )}
        {offersCreating && (
          <Button
            disabled={isChecking || room.isUnknown || shortage !== undefined}
            // So that the focus stays during the check and returns here after the review.
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            aria-describedby={shortage && shortageId}
            onClick={onCreate}
          >
            {isChecking
              ? "Checking duplicates..."
              : `Create ${newWordCount} Cards`}
          </Button>
        )}
      </div>
    </div>
  )
}
