import { useEffect, useEffectEvent } from "react"
import { isPlainPress, ownsEnter } from "@/study/studyKeys"
import type { Decision } from "./api"

/**
 * What a key press asks of the word on the flashcard: to turn the card or to
 * decide. `null` when the press is left alone: a held key repeating, a shortcut
 * with Ctrl, Alt or Command/Windows, a key in an open menu, or Enter on a focused
 * button or link.
 */
function triageKeyAction(event: KeyboardEvent): "turn" | Decision | null {
  if (!isPlainPress(event)) return null
  const focused = event.target instanceof Element ? event.target : null
  if (focused?.closest('[role="menu"]')) return null
  switch (event.key.toLowerCase()) {
    case "enter":
      return focused?.closest(ownsEnter) ? null : "turn"
    case "arrowleft":
    case "k":
      return "KNOWN"
    case "arrowright":
    case "n":
      return "LEARN"
    default:
      return null
  }
}

/** Turns the flashcard and decides by keyboard, wherever the focus is on the page. */
export function useTriageKeys({
  onTurn,
  onDecide,
}: {
  onTurn: () => void
  onDecide: (decision: Decision) => void
}) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const action = triageKeyAction(event)
    if (action === null) return
    event.preventDefault()
    if (action === "turn") onTurn()
    else onDecide(action)
  })

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
}
