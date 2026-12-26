import type { LearningState } from "./api"

/**
 * The learning states in the order a learner meets them, each with its name,
 * its fill colour and the class of the text colour that reads on it. The fill
 * is a value because the study queue animates it. The text colours are
 * important so a focused menu item, which recolours its content, keeps them.
 */
export const learningStates: {
  state: LearningState
  label: string
  fill: string
  text: string
}[] = [
  {
    state: "new",
    label: "New",
    fill: "var(--primary)",
    text: "text-primary-foreground!",
  },
  {
    state: "learning",
    label: "Learning",
    fill: "var(--success)",
    text: "text-success-foreground!",
  },
  {
    state: "review",
    label: "Review",
    fill: "var(--warn)",
    text: "text-warn-foreground!",
  },
  {
    state: "relearning",
    label: "Relearning",
    fill: "var(--destructive)",
    text: "text-destructive-foreground!",
  },
]
