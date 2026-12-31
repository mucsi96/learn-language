import { useState } from "react"
import type { SourcePage } from "./api"
import { overlap, type Area } from "./areas"
import { useSourceWords } from "./useSourceWords"

/**
 * The areas selected and confirmed on a page, and the words found in the
 * confirmed ones; `isFinding` tells whether words are being found on any page of
 * the source. `select` adds an area unless it overlaps a selected one, and
 * `remove` takes a selected one away. `confirm` has the words in the selected
 * areas found. `cancel` clears the selected areas and the confirmed ones of all
 * pages of the source.
 */
export function usePageWords(sourceId: string, { fileName, page }: SourcePage) {
  // Not confirmed yet, in the order they were selected.
  const [selected, setSelected] = useState<Area[]>([])
  const source = useSourceWords(sourceId)

  return {
    selected,
    confirmed: source.confirmed.map((request) => ({
      ...request,
      areas: request.areas
        .filter((area) => area.fileName === fileName && area.page === page)
        .map(({ edges }) => edges),
    })),
    isFinding: source.confirmed.some(({ words }) => words === null),
    select: (area: Area) =>
      setSelected((others) =>
        others.some((other) => overlap(other, area))
          ? others
          : [...others, area]
      ),
    remove: (area: Area) =>
      setSelected((areas) => areas.filter((other) => other !== area)),
    cancel: () => {
      setSelected([])
      source.cancel()
    },
    confirm: () => {
      setSelected([])
      source.confirm(selected.map((edges) => ({ fileName, page, edges })))
    },
  }
}
