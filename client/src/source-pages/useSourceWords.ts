import type { CardType } from "@/cards/card-import"
import { useFindWords, useSourceCards, type SourceCard } from "./api"
import type { PlacedArea } from "./areas"
import {
  newWords,
  pageOf,
  type WordOnPage,
  type WordWithCard,
} from "./found-words"
import { useSourceAreas, type ConfirmedRequest } from "./source-words"

/** Areas confirmed together as the page shows them, each word with its card if it has one. */
export type ShownRequest = Omit<ConfirmedRequest, "words"> & {
  words: WordWithCard[] | null
}

/**
 * The areas selected and confirmed on all pages of the source, and the words
 * found in the confirmed ones, each with its card if it has one: `null` until
 * they are found and the source's cards are known. `newWords` are those of them
 * that a card can be made for. `isFinding` tells whether the models are still
 * being asked. The number of a selected area is its position. `select` adds an
 * area unless it overlaps a selected one, and `remove` takes a selected one
 * away. `removeWords` takes away the words that give one of the cards `cardIds`,
 * now and whenever they are found again in the source. `confirm` has the words in the
 * selected areas found, all of them together; when that fails, these areas are
 * gone. `cancel` clears all areas, also those whose words are still being found,
 * but brings no removed word back. `cardType` is the kind of cards the learner
 * chose with `chooseCardType` to make from the source, or `null`; vocabulary
 * counts as chosen when the source gets further `cardTypes` while it has areas.
 */
export function useSourceWords(
  sourceId: string,
  cardTypes: string[] | undefined
) {
  const { areas, dispatch, nextId } = useSourceAreas(sourceId, cardTypes)
  const { mutateAsync: findWords } = useFindWords(sourceId)
  const { selected, confirmed, removedWords, cardType } = areas
  const { data: cards } = useSourceCards(sourceId, confirmed.length > 0)
  const shown = confirmed.map((request): ShownRequest => ({
    ...request,
    words:
      request.words && cards
        ? asShown(request.words, cards, removedWords)
        : null,
  }))

  return {
    selected,
    confirmed: shown,
    newWords: newWords(shown),
    cardType,
    isFinding: confirmed.some(({ words }) => words === null),
    chooseCardType: (cardType: CardType) =>
      dispatch({ type: "cardTypeChosen", cardType }),
    select: (area: PlacedArea) => dispatch({ type: "selected", area }),
    remove: (area: PlacedArea) => dispatch({ type: "removed", area }),
    removeWords: (cardIds: string[]) =>
      dispatch({ type: "wordsRemoved", cardIds }),
    cancel: () => dispatch({ type: "cancelled" }),
    confirm: () => {
      const id = nextId()
      dispatch({ type: "confirmed", id, areas: selected })
      // The promise, as the callbacks of `mutate` are skipped once the page viewer has been left.
      findWords(selected).then(
        (words) =>
          dispatch({
            type: "found",
            id,
            words: words.map((word) => ({
              ...word,
              page: pageOf(word.word, selected),
            })),
          }),
        () => dispatch({ type: "failed", id })
      )
    },
  }
}

const asShown = (
  words: WordOnPage[],
  cards: ReadonlyMap<string, SourceCard>,
  removedWords: string[]
): WordWithCard[] =>
  words.map((word) => {
    const { translation } = word
    const card = (translation && cards.get(translation.cardId)) ?? null
    return {
      ...word,
      card,
      resemblesCard:
        !card &&
        translation !== null &&
        [...cards.keys()].some((id) => id.startsWith(translation.cardIdPrefix)),
      isRemoved:
        translation !== null && removedWords.includes(translation.cardId),
    }
  })
