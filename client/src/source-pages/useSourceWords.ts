import {
  useFindWords,
  useSourceCards,
  type FoundWord,
  type SourceCard,
} from "./api"
import type { PlacedArea } from "./areas"
import type { WordWithCard } from "./found-words"
import { useSourceAreas, type ConfirmedRequest } from "./source-words"

/** Areas confirmed together as the page shows them, each word with its card if it has one. */
export type ShownRequest = Omit<ConfirmedRequest, "words"> & {
  words: WordWithCard[] | null
}

/**
 * The areas selected and confirmed on all pages of the source, and the words
 * found in the confirmed ones, each with its card if it has one: `null` until
 * they are found and the source's cards are known. `isFinding` tells whether the
 * models are still being asked. The number of a selected area is its position.
 * `select` adds an area unless it overlaps a selected one, and `remove` takes a
 * selected one away. `confirm` has the words in the selected areas found, all of
 * them together; when that fails, these areas are gone. `cancel` clears all
 * areas, also those whose words are still being found.
 */
export function useSourceWords(sourceId: string) {
  const { areas, dispatch, nextId } = useSourceAreas(sourceId)
  const { mutateAsync: findWords } = useFindWords(sourceId)
  const { selected, confirmed } = areas
  const { data: cards } = useSourceCards(sourceId, confirmed.length > 0)

  return {
    selected,
    confirmed: confirmed.map((request): ShownRequest => ({
      ...request,
      words: request.words && cards ? withCards(request.words, cards) : null,
    })),
    isFinding: confirmed.some(({ words }) => words === null),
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

const withCards = (
  words: FoundWord[],
  cards: ReadonlyMap<string, SourceCard>
): WordWithCard[] =>
  words.map((word) => ({
    ...word,
    card: (word.translation && cards.get(word.translation.cardId)) ?? null,
  }))
