import { useState } from "react"
import { cardTypeOrder } from "@/cards/card-import"
import type { SourceDetails } from "@/sources/api"
import type { PlacedArea } from "./areas"
import { isWord, type NewFound } from "./found-words"
import { isPageCardType } from "./page-card-types"
import { useCardCreation } from "./useCardCreation"
import { useDuplicateReview } from "./useDuplicateReview"
import { useImageRoom } from "./useImageRoom"
import { useSourceWords } from "./useSourceWords"

/**
 * Making cards from areas of the source's pages, for the viewer of any of them.
 *
 * With `offersSelecting` areas can be selected on a page. `cardTypeChoice` is what
 * `CardTypeField` needs, or `null` when there is nothing to choose. The `selected`
 * and `confirmed` areas are those of all pages, and change with `select`,
 * `remove` and `removeWords` as `useSourceWords` tells. The rest, from confirming
 * the areas to the finished cards, is done by `CardMakingSteps` with the `steps`.
 *
 * `visit` is the address of the page opened, for each of which the room for
 * pictures is checked again.
 */
export function useCardMaking(
  sourceId: string,
  source: SourceDetails | null | undefined,
  visit: string
) {
  const cardTypes = cardTypeOrder.filter((type) =>
    source?.cardTypes.includes(type)
  )
  const offersSelecting =
    (source?.sourceType === "PDF" || source?.sourceType === "IMAGES") &&
    cardTypes.some(isPageCardType)
  const offersCardTypes = offersSelecting && cardTypes.length > 1
  const {
    selected,
    confirmed,
    newWords,
    cardType,
    isFinding,
    chooseCardType,
    select,
    remove,
    removeWords,
    cancel,
    confirm,
  } = useSourceWords(sourceId, source?.cardTypes)
  const creation = useCardCreation(sourceId)
  // What grammar cards are to be created from once the learner has chosen their topic.
  const [withoutTopic, setWithoutTopic] = useState<{
    words: NewFound[]
    areas: PlacedArea[]
  } | null>(null)
  const review = useDuplicateReview({
    sourceId,
    newWords,
    confirmed,
    onSkip: removeWords,
    onReviewed: (words, areas) => {
      if (words.some(({ type }) => type === "GRAMMAR"))
        setWithoutTopic({ words, areas })
      else creation.create(words, areas, null)
    },
  })
  const room = useImageRoom(newWords, visit)
  // While their cards are being created, the words are no longer offered.
  const offeredWords = creation.isCreating ? [] : newWords

  return {
    offersSelecting,
    cardTypeChoice: offersCardTypes
      ? {
          offered: cardTypes,
          chosen: cardType,
          // The words in these areas were found for cards of this type.
          isLocked: confirmed.length > 0,
          onChoose: chooseCardType,
        }
      : null,
    selected,
    confirmed,
    select,
    remove,
    removeWords,
    steps: {
      selection: {
        selectedCount: selected.length,
        canConfirm: cardType !== null,
        needsCardType: offersCardTypes && cardType === null,
        newWordCount: offeredWords.length,
        room,
        isFinding,
        isChecking: review.isChecking,
        onCancel: cancel,
        onConfirm: confirm,
        onCreate: review.check,
      },
      extractedItems: {
        // The words of a word list are highlighted where they are printed.
        items:
          source?.formatType === "FLOWING_TEXT"
            ? offeredWords.filter(isWord)
            : [],
        onRemove: (cardId: string) => removeWords([cardId]),
      },
      duplicateReview: review.duplicates && {
        duplicates: review.duplicates,
        onContinue: review.resume,
        onCancel: review.cancel,
      },
      topicChoice: withoutTopic && {
        onContinue: (topic: string) => {
          setWithoutTopic(null)
          creation.create(withoutTopic.words, withoutTopic.areas, topic)
        },
        onCancel: () => setWithoutTopic(null),
      },
      completion: creation.progress && {
        progress: creation.progress,
        isBusy: creation.isRemembering,
        onClose: creation.close,
      },
    },
  }
}
