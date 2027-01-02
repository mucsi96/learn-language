import { useCreateSentences } from "@/photo-grammar/api"
import { useFindWords, useSourceCards, type SourceCard } from "./api"
import type { PlacedArea } from "./areas"
import {
  cardIdOf,
  germanOf,
  isWord,
  newWords,
  pageOf,
  type FoundOnPage,
  type FoundWithCard,
} from "./found-words"
import { onlyPageCardType, type PageCardType } from "./page-card-types"
import {
  useSourceAreas,
  type ConfirmedRequest,
  type PhotoWork,
} from "./source-words"

/** Areas confirmed together as the page shows them, each word with its card if it has one. */
export type ShownRequest = Omit<ConfirmedRequest, "words"> & {
  words: FoundWithCard[] | null
}

/** Having sentences written from the photo of a grammar lesson, and how far that is. */
export type PhotoSentences = PhotoWork & {
  /** Whether none can be written, as areas are confirmed for cards of another type. */
  isBlocked: boolean
  chooseCount: (count: number) => void
  /** Has them written from the photo `photoId`, which waits at the source. */
  create: (photoId: string) => void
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
 * but brings no removed word back.
 *
 * `cardType` is the kind of cards to make from the source: its only one, or the
 * one the learner chose with `chooseCardType`. It decides whether `confirm` has
 * words or sentences found, which are treated alike. While it is `null`, nothing
 * can be confirmed. The only one counts as chosen when the source gets further
 * `cardTypes` while it has areas. When the source loses a card type, the areas
 * confirmed with it are gone, and so is the choice of it. It is not to be changed
 * while `isCardTypeLocked`: when areas are confirmed, and from having sentences
 * written from a photo until each of them has a card or is removed.
 *
 * With `photoSentences` sentences are written from a photo instead of found in
 * areas, which chooses grammar cards. Once they are there they are treated alike,
 * as a confirmed request without areas, which `cancel` keeps and the sentences of the
 * next photo replace.
 */
export function useSourceWords(
  sourceId: string,
  cardTypes: string[] | undefined
) {
  const { areas, dispatch, nextId } = useSourceAreas(sourceId, cardTypes)
  const { mutateAsync: findWords } = useFindWords(sourceId)
  const { mutateAsync: createSentences } = useCreateSentences(sourceId)
  const { selected, confirmed, removedWords, photo } = areas
  const cardType = onlyPageCardType(cardTypes ?? []) ?? areas.cardType
  const isWriting = photo.creation?.error === null
  const { data: cards } = useSourceCards(
    sourceId,
    confirmed.length > 0 || isWriting
  )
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
    isCardTypeLocked: isWriting || shown.some(locksCardType),
    isFinding: confirmed.some(({ words }) => words === null),
    chooseCardType: (cardType: PageCardType) =>
      dispatch({ type: "cardTypeChosen", cardType }),
    select: (area: PlacedArea) => dispatch({ type: "selected", area }),
    remove: (area: PlacedArea) => dispatch({ type: "removed", area }),
    removeWords: (cardIds: string[]) =>
      dispatch({ type: "wordsRemoved", cardIds }),
    cancel: () => dispatch({ type: "cancelled" }),
    confirm: () => {
      if (cardType === null) return
      const id = nextId()
      dispatch({ type: "confirmed", id, cardType, areas: selected })
      // The promise, as the callbacks of `mutate` are skipped once the page viewer has been left.
      findWords({ cardType, areas: selected }).then(
        (words) =>
          dispatch({
            type: "found",
            id,
            words: words.map((found) => ({
              ...found,
              page: pageOf(germanOf(found), selected),
            })),
          }),
        () => dispatch({ type: "failed", id })
      )
    },
    photoSentences: {
      ...photo,
      isBlocked: confirmed.some(({ cardType }) => cardType !== "GRAMMAR"),
      chooseCount: (count) => dispatch({ type: "photoCountChosen", count }),
      create: (photoId) => {
        if (isWriting) return
        const id = nextId()
        dispatch({ type: "sentencesRequested", photoId })
        // The promise, for the same reason as in `confirm`.
        createSentences(photo.count).then(
          (sentences) =>
            dispatch({
              type: "sentencesWritten",
              id,
              words: sentences.map((found) => ({ ...found, page: null })),
            }),
          (error: Error) =>
            dispatch({
              type: "sentencesFailed",
              photoId,
              error: error.message,
            })
        )
      },
    } satisfies PhotoSentences,
  }
}

/** Sentences from a photo also do while it is not known which of them have a card. */
const locksCardType = ({ fromPhoto, words }: ShownRequest): boolean =>
  !fromPhoto || words === null || newWords([{ words }]).length > 0

const asShown = (
  words: FoundOnPage[],
  cards: ReadonlyMap<string, SourceCard>,
  removedWords: string[]
): FoundWithCard[] =>
  words.map((found) => {
    const cardId = cardIdOf(found)
    const card = (cardId !== null && cards.get(cardId)) || null
    return {
      ...found,
      card,
      resemblesCard: !card && beginsLikeCard(found, cards),
      isRemoved: cardId !== null && removedWords.includes(cardId),
    }
  })

/** Whether one of the cards begins like the word's. Sentences that begin alike are no duplicates. */
function beginsLikeCard(
  found: FoundOnPage,
  cards: ReadonlyMap<string, SourceCard>
): boolean {
  if (!isWord(found) || found.translation === null) return false
  const { cardIdPrefix } = found.translation
  return [...cards.keys()].some((id) => id.startsWith(cardIdPrefix))
}
