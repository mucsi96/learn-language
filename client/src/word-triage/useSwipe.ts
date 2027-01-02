import { type MouseEvent, type PointerEvent, useRef, useState } from "react"

export type SwipeDirection = "left" | "right"

/** From this far away on, in pixels on the screen, it is no tap any more. */
const dragDistance = 8
/** How far to the side the direction shows, and how far letting go swipes. */
const hintDistance = 24
const swipeDistance = 110

/**
 * Lets the learner swipe the element that gets the `handlers` to the left or
 * right, with a finger or the main mouse button. It needs `touch-action: pan-y`:
 * then the browser scrolls when a finger moves up or down, and ends the drag.
 * `onTap` is called for a click that does not end a drag, also one by keyboard.
 */
export function useSwipe({
  onSwipe,
  onTap,
}: {
  onSwipe: (direction: SwipeDirection) => void
  onTap: () => void
}) {
  const [{ offset, isReturning }, setPlace] = useState(atRest)
  const start = useRef<{ pointerId: number; x: number; y: number }>(null)
  const wasDragged = useRef(false)

  function returnToPlace() {
    start.current = null
    setPlace({ offset: 0, isReturning: true })
  }

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      // Not a second finger or another mouse button.
      if (!event.isPrimary || event.button !== 0) return
      // So the drag goes on when the pointer leaves the element.
      event.currentTarget.setPointerCapture(event.pointerId)
      const { pointerId, clientX: x, clientY: y } = event
      start.current = { pointerId, x, y }
      wasDragged.current = false
    },
    onPointerMove: (event: PointerEvent) => {
      if (start.current?.pointerId !== event.pointerId) return
      const offset = event.clientX - start.current.x
      const distance = Math.hypot(offset, event.clientY - start.current.y)
      if (distance >= dragDistance) wasDragged.current = true
      setPlace({ offset, isReturning: false })
    },
    onPointerUp: (event: PointerEvent) => {
      if (start.current?.pointerId !== event.pointerId) return
      const direction = directionOf(
        event.clientX - start.current.x,
        swipeDistance
      )
      if (!direction) return returnToPlace()
      start.current = null
      // What comes next is there at once, instead of moving in from the side.
      setPlace(atRest)
      onSwipe(direction)
    },
    onPointerCancel: (event: PointerEvent) => {
      if (start.current?.pointerId === event.pointerId) returnToPlace()
    },
    onClick: (event: MouseEvent) => {
      // Not every drag is followed by a click, so the next one may be by
      // keyboard, which has no `detail`.
      if (!wasDragged.current || event.detail === 0) onTap()
    },
  }

  return {
    /** How far the element is dragged to the right, in pixels; negative to the left. */
    offset,
    /** Whether it was let go without swiping, and so goes back to its place. */
    isReturning,
    /** Where the drag is going, once it is clear. */
    direction: directionOf(offset, hintDistance),
    handlers,
  }
}

const atRest = { offset: 0, isReturning: false }

/** The side to which `offset` is at least `distance` away. */
function directionOf(offset: number, distance: number): SwipeDirection | null {
  if (Math.abs(offset) < distance) return null
  return offset < 0 ? "left" : "right"
}
