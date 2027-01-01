import { useEffect, useRef, useState } from "react"
import { useFindDuplicates, type Duplicate } from "./api"
import type { PlacedArea } from "./areas"
import {
  cardIdOf,
  isWord,
  newWords as newWordsIn,
  type NewFound,
} from "./found-words"
import type { ShownRequest } from "./useSourceWords"

/** The new words that cards are to be created for, and the requests they were found by. */
type Batch = { cardIds: string[]; requestIds: number[] }

/**
 * The step before the cards of the source's `newWords` are created: `check` has
 * AI look for duplicates among them. When it finds any, these are the
 * `duplicates` to review, otherwise `null`: `resume` leaves out the words that
 * give the cards `skipped`, which `onSkip` gets, and `cancel` drops them all.
 * `isChecking` is true while the models are asked. Leaving the page viewer
 * meanwhile gives up the check.
 *
 * `onReviewed` gets the words to create cards for and the areas they were found
 * in. The page can be used during the check, so these are the words that are
 * still new and the areas that are still `confirmed` by then, and no later ones.
 * It is not called when no word is left. When the check fails, no word counts
 * as a duplicate.
 *
 * Sentences are never duplicates. Without new words they are passed on at once.
 */
export function useDuplicateReview({
  sourceId,
  newWords,
  confirmed,
  onSkip,
  onReviewed,
}: {
  sourceId: string
  newWords: NewFound[]
  confirmed: ShownRequest[]
  onSkip: (cardIds: string[]) => void
  onReviewed: (words: NewFound[], areas: PlacedArea[]) => void
}) {
  const { mutate: findDuplicates, isPending } = useFindDuplicates(sourceId)
  const [review, setReview] = useState<{
    batch: Batch
    duplicates: Duplicate[]
  } | null>(null)
  // The answer arrives long after the render that asked for it.
  const latestConfirmed = useRef(confirmed)
  useEffect(() => {
    latestConfirmed.current = confirmed
  })

  /** What still holds of the batch. */
  function remaining({ cardIds, requestIds }: Batch) {
    const requests = latestConfirmed.current.filter(({ id }) =>
      requestIds.includes(id)
    )
    return {
      words: newWordsIn(requests).filter((found) =>
        cardIds.includes(cardIdOf(found))
      ),
      areas: requests.flatMap(({ areas }) => areas),
    }
  }

  function check() {
    const batch = {
      cardIds: newWords.map((found) => cardIdOf(found)),
      requestIds: confirmed
        .filter(({ words }) => words !== null)
        .map(({ id }) => id),
    }
    const toCompare = newWords.filter(isWord)
    if (toCompare.length === 0) return goOn(batch, [])
    findDuplicates(toCompare, {
      // Skipped once the page viewer has been left.
      onSettled: (found = []) => goOn(batch, found),
    })
  }

  /** Has those `found` that still matter reviewed, or else the cards created. */
  function goOn(batch: Batch, found: Duplicate[]) {
    const { words, areas } = remaining(batch)
    const duplicates = found.filter(({ cardId }) =>
      words.some((word) => cardIdOf(word) === cardId)
    )
    if (duplicates.length > 0) setReview({ batch, duplicates })
    else if (words.length > 0) onReviewed(words, areas)
  }

  function resume(skipped: string[]) {
    if (review === null) return
    const { words, areas } = remaining(review.batch)
    const kept = words.filter((found) => !skipped.includes(cardIdOf(found)))
    setReview(null)
    onSkip(skipped)
    if (kept.length > 0) onReviewed(kept, areas)
  }

  return {
    check,
    isChecking: isPending,
    duplicates: review?.duplicates ?? null,
    resume,
    cancel: () => setReview(null),
  }
}
