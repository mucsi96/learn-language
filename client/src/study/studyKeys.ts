import { useEffect, useEffectEvent } from "react"
import type { Grade } from "./api"

/** What a key press asks of the shown card: to turn it over or to grade it. */
export type StudyKeyAction = "toggle" | Grade

/** Selects the elements that keep Enter for themselves. */
export const ownsEnter =
  'button, a, [role="button"], [role="link"], [role="menuitem"]'

/** The key codes TV browsers give the remote control's Red and Green keys. */
const redKeyCode = 403
const greenKeyCode = 404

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
 * Whether the press is one of its own: not a held key repeating, text being
 * composed or a shortcut with Ctrl, Alt or Command/Windows.
 */
export function isPlainPress(event: KeyboardEvent): boolean {
  return !(
    event.repeat ||
    event.isComposing ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  )
}

/**
 * The study action of a key press, or `null` when the press is left alone: a
 * held key repeating, text being composed or typed, a shortcut with Ctrl, Alt
 * or Command/Windows, or Enter on a focused button, link or menu item.
 */
export function studyKeyAction(event: KeyboardEvent): StudyKeyAction | null {
  if (!isPlainPress(event)) return null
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
    case "colorf0red":
      return "INCORRECT"
    case "k":
    case "colorf1green":
      return "CORRECT"
  }
  // Some TV browsers report the remote's coloured keys only by their key code.
  switch (event.keyCode) {
    case redKeyCode:
      return "INCORRECT"
    case greenKeyCode:
      return "CORRECT"
    default:
      return null
  }
}

/**
 * Turns the shown card over and grades it from the keyboard or a remote
 * control, wherever the focus is on the page, while `enabled`. Only a `revealed` card is graded.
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
