import type { Grade } from "./fsrs"

/** The parts of a `keydown` event the study shortcuts read. */
export type ShortcutEvent = Pick<
  KeyboardEvent,
  | "key"
  | "target"
  | "defaultPrevented"
  | "repeat"
  | "isComposing"
  | "ctrlKey"
  | "altKey"
  | "metaKey"
>

/** Legacy `GRADE_BY_KEY`: remote colour keys and `j`/`k`. */
const GRADE_BY_KEY = new Map<string, Grade>([
  ["Red", "Again"],
  ["Green", "Good"],
  ["j", "Again"],
  ["k", "Good"],
])

/** The target may be the `document` (remote keys), which has neither. */
type ShortcutTarget = {
  isContentEditable?: boolean
  closest?: (selectors: string) => unknown
}

/**
 * Legacy `learn-card`'s `handleKeydown` rule: what a key press on the study
 * page does to the shown card, or `null` when it is ignored. The caller checks
 * that a card is shown and nothing is loading, grading or skipping.
 */
export function studyShortcut(
  event: ShortcutEvent,
  isRevealed: boolean
): "toggle" | Grade | null {
  if (
    event.defaultPrevented ||
    event.repeat ||
    event.isComposing ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  ) {
    return null
  }

  const target = event.target as ShortcutTarget | null
  if (
    target?.isContentEditable ||
    target?.closest?.('input, select, textarea, [role="textbox"]')
  ) {
    return null
  }

  const isInteractiveElement = target?.closest?.(
    "button, a, input, select, textarea"
  )
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key

  if (
    key === "h" ||
    key === "l" ||
    (key === "Enter" && !isInteractiveElement)
  ) {
    return "toggle"
  }

  return (isRevealed && GRADE_BY_KEY.get(key)) || null
}
