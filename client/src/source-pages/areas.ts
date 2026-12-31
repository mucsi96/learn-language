/** A place on a page, in points from its top left corner. */
export type Point = { x: number; y: number }

/** A rectangle on a page. Its edges are in points, from the page's top left corner. */
export type Area = { left: number; top: number; right: number; bottom: number }

/** An area with the page and the PDF of the source it is on. */
export type PlacedArea = { fileName: string; page: number; edges: Area }

/** The rectangle between two places, in whatever direction, without what is outside the page. */
export function areaBetween(
  start: Point,
  end: Point,
  page: { width: number; height: number }
): Area {
  const within = (length: number, value: number) =>
    Math.min(Math.max(value, 0), length)
  return {
    left: within(page.width, Math.min(start.x, end.x)),
    top: within(page.height, Math.min(start.y, end.y)),
    right: within(page.width, Math.max(start.x, end.x)),
    bottom: within(page.height, Math.max(start.y, end.y)),
  }
}

/** Whether two areas have a part in common; touching each other is none. */
export function overlap(a: Area, b: Area): boolean {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  )
}

export function contains(area: Area, { x, y }: Point): boolean {
  return area.left <= x && x <= area.right && area.top <= y && y <= area.bottom
}
