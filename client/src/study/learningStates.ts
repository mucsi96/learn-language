import type { LearningState } from "./api"

/**
 * The learning states in the order a learner meets them, each with its name,
 * its fill and the text colour that reads on it. The text colours are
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
    fill: "bg-primary",
    text: "text-primary-foreground!",
  },
  {
    state: "learning",
    label: "Learning",
    fill: "bg-success",
    text: "text-success-foreground!",
  },
  {
    state: "review",
    label: "Review",
    fill: "bg-warn",
    text: "text-warn-foreground!",
  },
  {
    state: "relearning",
    label: "Relearning",
    fill: "bg-destructive",
    text: "text-destructive-foreground!",
  },
]
