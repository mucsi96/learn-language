import type { AudioProgress, AudioStep, CardProgress } from "./audio-making"
import { ProgressDialog, ProgressMarks, ProviderCalls } from "./progress-dialog"

/** How much of a text a hint shows, in characters. */
const shownLength = 30

function shortened(text: string): string {
  // Code points, so no character is cut in half.
  const characters = Array.from(text)
  return characters.length > shownLength
    ? `${characters.slice(0, shownLength).join("")}...`
    : text
}

/** What the learner reads while a card is in progress. */
function stepText(step: AudioStep): string {
  switch (step.name) {
    case "started":
      return "Generating audio..."
    case "read":
      return `Generated "${shortened(step.text)}"`
    case "saving":
      return "Updating card..."
  }
}

/** What is happening to the card, or what became of it. */
function hint(card: CardProgress): string {
  switch (card.state) {
    case "waiting":
      return `${card.name}: Queued`
    case "working":
      return `${card.name}: ${stepText(card.step)}`
    case "completed":
      return `${card.name}: Done`
    case "failed":
      return `${card.name}: Error - ${card.reason}`
  }
}

/**
 * Shows how far the making of each card's audio is, why cards failed, and how
 * many texts are being read and wait for their turn. It shows no card when no
 * audio can be made at all, and can be closed then.
 */
export function AudioDialog({
  progress: { total, cards },
  onClose,
}: {
  progress: AudioProgress
  onClose: () => void
}) {
  const working = cards.filter((card) => card.state === "working")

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
          name: card.name,
          state: card.state,
          hint: hint(card),
        }))}
      />
      <ProviderCalls
        heading="Audio API"
        active={working.reduce((sum, { reading }) => sum + reading, 0)}
        waiting={working.reduce((sum, { unstarted }) => sum + unstarted, 0)}
      />
    </ProgressDialog>
  )
}
