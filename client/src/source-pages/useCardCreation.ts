import { useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { useDraftCompletion } from "@/cards/draft-completion"
import { refreshSourceCards, useAddCards, useRememberAreas } from "./api"
import type { PlacedArea } from "./areas"
import { cardIdOf, germanOf, type FoundForCard } from "./found-words"
import { refreshImageRoom } from "./useImageRoom"

/**
 * Creates cards of the source: `create` adds one for each of the new `words`,
 * which may also be sentences, as a draft, all at once, and then completes them.
 * Sentences get grammar cards with the `grammarTopic` unless that is `null`.
 * A word whose card is there by then fails. `progress` tells how far each card is
 * until `close`, and `isCreating` is true until the source's cards are read and
 * the room for pictures is checked again, so that the source's new words and
 * whether their cards can be created are up to date.
 *
 * Once all cards are finished and at least one is completed, the `areas` given to
 * `create`, in which the words were found, are remembered, if there are any.
 * `isRemembering` is true from `create` until that has succeeded or failed, or
 * is known not to happen.
 */
export function useCardCreation(sourceId: string) {
  const queryClient = useQueryClient()
  const { mutateAsync: addCards } = useAddCards(sourceId)
  const { mutateAsync: rememberAreas } = useRememberAreas(sourceId)
  const [isCreating, setIsCreating] = useState(false)
  const [isRemembering, setIsRemembering] = useState(false)
  // Kept from `create` on: others may be confirmed, or all cancelled, meanwhile.
  const createdFrom = useRef<PlacedArea[]>([])

  async function remember(completed: number) {
    if (completed > 0 && createdFrom.current.length > 0) {
      // A failure is reported as everywhere in the app. The areas are sent again
      // with the next cards, like all that are still confirmed by then.
      await rememberAreas(createdFrom.current).catch(() => {})
    }
    setIsRemembering(false)
  }

  const { progress, start, close } = useDraftCompletion(
    sourceId,
    async (completed) => {
      void remember(completed)
      await Promise.all([
        refreshSourceCards(queryClient, sourceId),
        refreshImageRoom(queryClient),
      ])
      setIsCreating(false)
    }
  )

  async function addDrafts(found: FoundForCard[], grammarTopic: string | null) {
    const existing = await addCards({ found, grammarTopic })
    return new Map(
      existing.map((card) => [
        card.id,
        `Card ${card.id} already exists in source ${card.sourceId}`,
      ])
    )
  }

  function create(
    words: FoundForCard[],
    areas: PlacedArea[],
    grammarTopic: string | null
  ) {
    setIsCreating(true)
    setIsRemembering(true)
    createdFrom.current = areas
    void start(
      words.map((found) => ({ id: cardIdOf(found), name: germanOf(found) })),
      () => addDrafts(words, grammarTopic)
    )
  }

  return { progress, close, create, isCreating, isRemembering }
}
