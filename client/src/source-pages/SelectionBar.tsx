import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

/**
 * What can be done with the selected areas, and whether words are being found,
 * at the bottom right of the screen however far the page is scrolled. Nothing
 * is shown when there is neither.
 */
export function SelectionBar({
  selectedCount,
  isFinding,
  onConfirm,
}: {
  selectedCount: number
  isFinding: boolean
  onConfirm: () => void
}) {
  if (selectedCount === 0 && !isFinding) return null
  return (
    <div className="fixed right-[calc(env(safe-area-inset-right)+--spacing(4))] bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] z-10 flex items-center gap-3 rounded-lg bg-card p-3 shadow-overlay">
      {isFinding && <Spinner aria-label="Loading regions" className="size-6" />}
      {selectedCount > 0 && (
        <Button onClick={onConfirm}>Confirm selection ({selectedCount})</Button>
      )}
    </div>
  )
}
