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
 * instead.
 */
export function SelectionBar({
  selectedCount,
  newWordCount,
  room,
  isFinding,
  isChecking,
  onCancel,
  onConfirm,
  onCreate,
}: {
  selectedCount: number
  newWordCount: number
  room: ImageRoom
  isFinding: boolean
  isChecking: boolean
  onCancel: () => void
  onConfirm: () => void
  onCreate: () => void
}) {
  const shortageId = useId()
  if (selectedCount === 0 && newWordCount === 0 && !isFinding && !isChecking)
    return null
  const offersCreating = selectedCount === 0 && (newWordCount > 0 || isChecking)
  const shortage = offersCreating && !isChecking ? room.shortage : undefined
  return (
    // On a phone the buttons, or the text and the button, may need a line each.
    <div className="h-32 sm:h-20">
      <div className="fixed right-[calc(env(safe-area-inset-right)+--spacing(4))] bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] z-10 flex max-w-[calc(100%-2rem)] flex-wrap items-center justify-end gap-3 rounded-lg bg-card p-3 shadow-overlay">
        {/* First, so that on a phone the indicator fits beside the button. */}
        {shortage && (
          <p id={shortageId} className="text-sm text-muted-foreground">
            Daily image limit reached ({shortage.calls}/{shortage.limit} used,{" "}
            {shortage.needed} needed)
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
            <Button onClick={onConfirm}>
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
