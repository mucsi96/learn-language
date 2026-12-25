import { useEffect, useEffectEvent } from "react"
import type { Grade } from "./api"

/** What a key press asks of the shown card: to turn it over or to grade it. */
export type StudyKeyAction = "toggle" | Grade

/** Elements that keep Enter for themselves. */
const ownsEnter = 'button, a, [role="button"], [role="link"], [role="menuitem"]'

/** Whether typing at `target` would go into text the learner is editing. */
function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  )
}

/**
 * The study action of a key press, or `null` when the press is left alone: a
 * held key repeating, text being composed or typed, a shortcut with Ctrl, Alt
 * or Command/Windows, or Enter on a focused button, link or menu item.
 */
export function studyKeyAction(event: KeyboardEvent): StudyKeyAction | null {
  if (event.repeat || event.isComposing) return null
  if (event.ctrlKey || event.altKey || event.metaKey) return null
  if (isTextField(event.target)) return null
  if (event.key === "Enter") {
    const owner =
      event.target instanceof Element && event.target.closest(ownsEnter)
    return owner ? null : "toggle"
  }
  switch (event.key.toLowerCase()) {
    case "h":
    case "l":
      return "toggle"
    case "j":
      return "INCORRECT"
    case "k":
      return "CORRECT"
    default:
      return null
  }
}

/**
 * Turns the shown card over and grades it from the keyboard, wherever the
 * focus is on the page, while `enabled`. Only a `revealed` card is graded.
 */
export function useStudyKeys({
  enabled,
  revealed,
  onToggle,
  onGrade,
}: {
  enabled: boolean
  revealed: boolean
  onToggle: () => void
  onGrade: (grade: Grade) => void
}) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!enabled) return
    const action = studyKeyAction(event)
    if (action === null) return
    event.preventDefault()
    if (action === "toggle") onToggle()
    else if (revealed) onGrade(action)
  })

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
}
