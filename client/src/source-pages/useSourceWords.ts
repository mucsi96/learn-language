import { useFindWords } from "./api"
import type { PlacedArea } from "./areas"
import { useSourceAreas } from "./source-words"

/**
 * The areas selected and confirmed on all pages of the source, and the words
 * found in the confirmed ones. The number of a selected area is its position.
 * `select` adds an area unless it overlaps a selected one, and `remove` takes a
 * selected one away. `confirm` has the words in the selected areas found, all of
 * them together; when that fails, these areas are gone. `cancel` clears all
 * areas, also those whose words are still being found.
 */
export function useSourceWords(sourceId: string) {
  const { areas, dispatch, nextId } = useSourceAreas(sourceId)
  const { mutateAsync: findWords } = useFindWords(sourceId)
  const { selected, confirmed } = areas

  return {
    selected,
    confirmed,
    select: (area: PlacedArea) => dispatch({ type: "selected", area }),
    remove: (area: PlacedArea) => dispatch({ type: "removed", area }),
    cancel: () => dispatch({ type: "cancelled" }),
    confirm: () => {
      const id = nextId()
      dispatch({ type: "confirmed", id, areas: selected })
      // The promise, as the callbacks of `mutate` are skipped once the page viewer has been left.
      findWords(selected).then(
        (words) => dispatch({ type: "found", id, words }),
        () => dispatch({ type: "failed", id })
      )
    },
  }
}
