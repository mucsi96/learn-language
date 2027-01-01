import {
  coverSamePart,
  isOnPage,
  type Area,
  type PagePlace,
  type PageSize,
  type PlacedArea,
} from "./areas"
import { PageArea } from "./PageArea"
import type { ShownRequest } from "./useSourceWords"

/**
 * The outlines of the areas on a page, placed over the positioned element around
 * it: those `remembered` on it, those of the source's `confirmed` and `selected`
 * areas that are on it, and the one being `dragged`.
 */
export function PageAreas({
  page,
  remembered,
  confirmed,
  selected,
  dragged,
  onRemove,
}: {
  page: PagePlace & PageSize
  remembered: Area[]
  confirmed: ShownRequest[]
  selected: PlacedArea[]
  dragged: Area | null
  onRemove: (area: PlacedArea) => void
}) {
  const extracted = [
    ...remembered,
    ...confirmed
      .flatMap(({ areas }) => areas)
      .filter((area) => isOnPage(area, page))
      .map(({ edges }) => edges)
      // One that is remembered by now is already among them.
      .filter(
        (area) => !remembered.some((other) => coverSamePart(area, other))
      ),
  ]
  const selectedHere = selected
    // Numbered across all pages of the source.
    .map((area, index) => ({ area, number: index + 1 }))
    .filter(({ area }) => isOnPage(area, page))
  return (
    <>
      {extracted.map((area, index) => (
        <PageArea key={index} page={page} area={area} state="extracted" />
      ))}
      {selectedHere.map(({ area, number }) => (
        <PageArea
          key={number}
          page={page}
          area={area.edges}
          state="selected"
          number={number}
          onRemove={() => onRemove(area)}
        />
      ))}
      {dragged && <PageArea page={page} area={dragged} state="dragged" />}
    </>
  )
}
