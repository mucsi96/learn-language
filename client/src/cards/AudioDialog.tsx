import type { AudioProgress, CardProgress } from "./audio-making"
import { ProgressDialog, ProgressMarks } from "./progress-dialog"

/** What is happening to the card, or what became of it. */
function hint(card: CardProgress): string {
  switch (card.state) {
    case "waiting":
      return `${card.word}: Queued`
    case "working":
      return `${card.word}: Generating audio...`
    case "completed":
      return `${card.word}: Done`
    case "failed":
      return `${card.word}: Error - ${card.reason}`
  }
}

/**
 * Shows how far the making of each card's audio is, and why cards failed. It
 * shows no card when no audio can be made at all, and can be closed then.
 */
export function AudioDialog({
  progress: { total, cards },
  onClose,
}: {
  progress: AudioProgress
  onClose: () => void
}) {
  return (
    <ProgressDialog
      title="Creating Audio"
      finished={cards.every(
        ({ state }) => state === "completed" || state === "failed"
      )}
      onClose={onClose}
    >
      <ProgressMarks
        heading="Audio"
        total={total}
        marks={cards.map((card) => ({
          id: card.id,
          name: card.word,
          state: card.state,
          hint: hint(card),
        }))}
      />
    </ProgressDialog>
  )
}
