import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A piece of text on one line. Lengths are in points, from the page's top left corner. */
export type Piece = {
  text: string
  /** The start of its baseline. */
  x: number
  y: number
  /** How long it is when printed. */
  width: number
  /** The font size. */
  size: number
  /** The direction of its baseline in degrees, clockwise; 0 is to the right. */
  angle: number
}

/** A page of a source's PDF with its printed size in points. */
export type SourcePage = {
  /** The number of the page shown, from 1 to `pageCount`. */
  page: number
  pageCount: number
  width: number
  height: number
  /** From top to bottom. */
  pieces: Piece[]
}

/**
 * The page `page` of the source's PDF, or its first or last page when the
 * number is outside the PDF. While it loads, the page before it stands in.
 *
 * Reading a page makes it the last visited one, hence the POST. So each visit
 * asks the server once: a page is neither kept after it is left, nor read again
 * while it is open, which could override a page opened on another device.
 */
export function useSourcePage(sourceId: string, page: number) {
  return useQuery({
    queryKey: ["source-page", sourceId, page],
    queryFn: ({ signal }) =>
      fetchApi<SourcePage>(
        `/api/source-page?${new URLSearchParams({ id: sourceId, page: String(page) })}`,
        { method: "POST", signal }
      ),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: 0,
  })
}

/** The address of a page of a source's PDF. */
export function sourcePagePath(sourceId: string, page: number): string {
  return `/sources/${encodeURIComponent(sourceId)}/pages/${page}`
}
