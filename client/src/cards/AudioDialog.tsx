import type { AudioProgress } from "./audio-making"
import { ProgressDialog, ProgressMarks } from "./progress-dialog"

/** What is happening to the card, or what became of it. */
function hint(card: AudioProgress): string {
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

/** Shows how far the making of each card's audio is, and why cards failed. */
export function AudioDialog({
  progress,
  onClose,
}: {
  progress: AudioProgress[]
  onClose: () => void
}) {
  return (
    <ProgressDialog
      title="Creating Audio"
      finished={progress.every(
        ({ state }) => state === "completed" || state === "failed"
      )}
      onClose={onClose}
    >
      <ProgressMarks
        heading="Audio"
        marks={progress.map((card) => ({
          id: card.id,
          name: card.word,
          state: card.state,
          hint: hint(card),
        }))}
      />
    </ProgressDialog>
  )
}
