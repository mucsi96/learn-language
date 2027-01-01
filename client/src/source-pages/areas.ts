/**
 * How large a page is, in the unit that places and areas on it are given in: points
 * for a page of a PDF, and `wholePicture` for a page image.
 */
export type PageSize = { width: number; height: number }

/** Areas of a page image are given in shares of its width and height, whatever its size. */
export const wholePicture: PageSize = { width: 1, height: 1 }

/** A place on a page, from its top left corner. */
export type Point = { x: number; y: number }

/** A rectangle on a page. Its edges are measured from the page's top left corner. */
export type Area = { left: number; top: number; right: number; bottom: number }

/**
 * A page of one of a source's PDFs, or a page image. The image is named besides its
 * page, as another one may take that page later.
 */
export type PagePlace = { page: number } & (
  { fileName: string; imageId?: never } | { imageId: number; fileName?: never }
)

/** An area with the page of the source it is on. */
export type PlacedArea = PagePlace & {
  edges: Area
  /**
   * The pieces of text in it, kept as its page may not be shown later. A page image
   * has none.
   */
  texts: string[]
}

/** The rectangle between two places, in whatever direction, without what is outside the page. */
export function areaBetween(start: Point, end: Point, page: PageSize): Area {
  const within = (length: number, value: number) =>
    Math.min(Math.max(value, 0), length)
  return {
    left: within(page.width, Math.min(start.x, end.x)),
    top: within(page.height, Math.min(start.y, end.y)),
    right: within(page.width, Math.max(start.x, end.x)),
    bottom: within(page.height, Math.max(start.y, end.y)),
  }
}

export function isOnPage(
  area: PlacedArea,
  { page, fileName, imageId }: PagePlace
): boolean {
  return (
    area.page === page && area.fileName === fileName && area.imageId === imageId
  )
}

/** Whether two areas have a part of a page in common; touching each other is none. */
export function overlap(one: PlacedArea, other: PlacedArea): boolean {
  const [a, b] = [one.edges, other.edges]
  return (
    isOnPage(one, other) &&
    a.left < b.right &&
    b.left < a.right &&
    a.top < b.bottom &&
    b.top < a.bottom
  )
}

/**
 * Whether two areas of one page have the same edges, in the single precision the
 * server keeps of them.
 */
export function coverSamePart(one: Area, other: Area): boolean {
  return (["left", "top", "right", "bottom"] as const).every(
    (edge) => Math.fround(one[edge]) === Math.fround(other[edge])
  )
}

export function contains(area: Area, { x, y }: Point): boolean {
  return area.left <= x && x <= area.right && area.top <= y && y <= area.bottom
}
