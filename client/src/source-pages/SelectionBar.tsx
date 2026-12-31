import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

/**
 * What can be done with the selected areas, and whether words are being found,
 * at the bottom right of the screen however far the page is scrolled. It takes
 * as much room where it is placed, so the end of the page can be scrolled clear
 * of it. Nothing is shown when there is neither.
 */
export function SelectionBar({
  selectedCount,
  isFinding,
  onCancel,
  onConfirm,
}: {
  selectedCount: number
  isFinding: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  if (selectedCount === 0 && !isFinding) return null
  return (
    // On a phone the buttons may need a line each.
    <div className="h-32 sm:h-20">
      <div className="fixed right-[calc(env(safe-area-inset-right)+--spacing(4))] bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] z-10 flex max-w-[calc(100%-2rem)] flex-wrap items-center justify-end gap-3 rounded-lg bg-card p-3 shadow-overlay">
        {isFinding && (
          <Spinner aria-label="Loading regions" className="size-6" />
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
      </div>
    </div>
  )
}
