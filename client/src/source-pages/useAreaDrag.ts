import { useState, type PointerEvent } from "react"
import { areaBetween, type Area, type PageSize, type Point } from "./areas"

/** A drag this wide or high on the screen, in pixels, is rather a shaky click. */
const largestClick = 5

/**
 * Lets the learner drag rectangles with the mouse over the element that shows a
 * page and gets the `handlers`, from a place without text: on a text, which is an
 * element inside it, dragging selects the text. Other pointers are left to the
 * browser, which scrolls with them. `onSelect` gets each rectangle once the button
 * is released; `dragged` is the one being dragged. Both are in the unit of the
 * page's size.
 */
export function useAreaDrag(page: PageSize, onSelect: (area: Area) => void) {
  const [drag, setDrag] = useState<{ start: Point; end: Point } | null>(null)

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      const isOnText = event.target !== event.currentTarget
      if (isOnText || event.pointerType !== "mouse" || event.button !== 0)
        return
      // So the drag also ends when the button is released outside the page.
      event.currentTarget.setPointerCapture(event.pointerId)
      const start = placeOf(event, page)
      setDrag({ start, end: start })
    },
    onPointerMove: (event: PointerEvent) => {
      if (drag) setDrag({ ...drag, end: placeOf(event, page) })
    },
    onPointerUp: (event: PointerEvent) => {
      if (!drag) return
      setDrag(null)
      const area = areaBetween(drag.start, placeOf(event, page), page)
      const scale = scaleOf(event.currentTarget, page)
      // Rounded, as converting from pixels and back is not exact.
      const isLarge = (pixels: number) => Math.round(pixels) > largestClick
      if (
        isLarge((area.right - area.left) * scale.x) &&
        isLarge((area.bottom - area.top) * scale.y)
      )
        onSelect(area)
    },
    onPointerCancel: () => setDrag(null),
  }

  return {
    dragged: drag && areaBetween(drag.start, drag.end, page),
    handlers,
  }
}

/** Where on the page the pointer is, which may be outside of it. */
function placeOf(event: PointerEvent, page: PageSize): Point {
  const { left, top } = event.currentTarget.getBoundingClientRect()
  const scale = scaleOf(event.currentTarget, page)
  return {
    x: (event.clientX - left) / scale.x,
    y: (event.clientY - top) / scale.y,
  }
}

/** How many pixels on the screen one unit of the page's size takes in each direction. */
function scaleOf(shown: Element, page: PageSize): Point {
  const { width, height } = shown.getBoundingClientRect()
  return { x: width / page.width, y: height / page.height }
}
