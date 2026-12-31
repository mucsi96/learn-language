import { useState, type PointerEvent } from "react"
import type { SourcePage } from "./api"
import { areaBetween, type Area, type Point } from "./areas"

/** A drag this wide or high on the screen, in pixels, is rather a shaky click. */
const largestClick = 5

/**
 * Lets the learner drag rectangles over the SVG of a page with the mouse, from a
 * place without text: on a text, dragging selects the text. Other pointers are
 * left to the browser, which scrolls with them. `onSelect` gets each rectangle
 * once the button is released; `dragged` is the one being dragged.
 */
export function useAreaDrag(page: SourcePage, onSelect: (area: Area) => void) {
  const [drag, setDrag] = useState<{ start: Point; end: Point } | null>(null)

  const handlers = {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      const isOnText = event.target !== event.currentTarget
      if (isOnText || event.pointerType !== "mouse" || event.button !== 0)
        return
      // So the drag also ends when the button is released outside the page.
      event.currentTarget.setPointerCapture(event.pointerId)
      const start = placeOf(event, page)
      setDrag({ start, end: start })
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (drag) setDrag({ ...drag, end: placeOf(event, page) })
    },
    onPointerUp: (event: PointerEvent<SVGSVGElement>) => {
      if (!drag) return
      setDrag(null)
      const area = areaBetween(drag.start, placeOf(event, page), page)
      const pixels = pixelsPerPoint(event.currentTarget, page)
      // Rounded, as converting to points and back is not exact.
      const isLarge = (length: number) =>
        Math.round(length * pixels) > largestClick
      if (isLarge(area.right - area.left) && isLarge(area.bottom - area.top))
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
function placeOf(event: PointerEvent<SVGSVGElement>, page: SourcePage): Point {
  const { left, top } = event.currentTarget.getBoundingClientRect()
  const pixels = pixelsPerPoint(event.currentTarget, page)
  return {
    x: (event.clientX - left) / pixels,
    y: (event.clientY - top) / pixels,
  }
}

const pixelsPerPoint = (svg: SVGSVGElement, page: SourcePage) =>
  svg.getBoundingClientRect().width / page.width
