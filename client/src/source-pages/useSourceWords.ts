import { useFindWords } from "./api"
import type { PlacedArea } from "./areas"
import { useSourceWordsStore } from "./source-words"

/**
 * The areas confirmed on all pages of the source, and the words found in them.
 * `confirm` has the words in areas found, all of them together; when that fails,
 * these areas are gone. `cancel` clears all of them, also those whose words are
 * still being found.
 */
export function useSourceWords(sourceId: string) {
  const { state, dispatch, nextId } = useSourceWordsStore()
  const { mutateAsync: findWords } = useFindWords(sourceId)

  return {
    confirmed: state.get(sourceId) ?? [],
    cancel: () => dispatch({ type: "cancelled", sourceId }),
    confirm: (areas: PlacedArea[]) => {
      const id = nextId()
      dispatch({ type: "confirmed", sourceId, id, areas })
      // The promise, as the callbacks of `mutate` are skipped once the page has been left.
      findWords(areas).then(
        (words) => dispatch({ type: "found", sourceId, id, words }),
        () => dispatch({ type: "failed", sourceId, id })
      )
    },
  }
}
