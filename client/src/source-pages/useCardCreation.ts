import { useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { useDraftCompletion } from "@/cards/draft-completion"
import { refreshSourceCards, useAddWordCards, useRememberAreas } from "./api"
import type { PlacedArea } from "./areas"
import type { NewWord } from "./found-words"
import { refreshImageRoom } from "./useImageRoom"
import type { ShownRequest } from "./useSourceWords"

/**
 * Creates a card of the source for each of its `newWords`: `create` adds them
 * all as drafts and then completes them. A word whose card is there by then
 * fails. `progress` tells how far each card is until `close`, and `isCreating`
 * is true until the source's cards are read and the room for pictures is checked
 * again, so that `newWords` and whether their cards can be created are up to date.
 *
 * Once all cards are finished and at least one is completed, the `confirmed`
 * areas whose words were found when `create` was called are remembered.
 * `isRemembering` is true from `create` until that has succeeded or failed, or
 * is known not to happen.
 */
export function useCardCreation(
  sourceId: string,
  newWords: NewWord[],
  confirmed: ShownRequest[]
) {
  const queryClient = useQueryClient()
  const { mutateAsync: addCards } = useAddWordCards(sourceId)
  const { mutateAsync: rememberAreas } = useRememberAreas(sourceId)
  const [isCreating, setIsCreating] = useState(false)
  const [isRemembering, setIsRemembering] = useState(false)
  // Kept from `create` on: others may be confirmed, or all cancelled, meanwhile.
  const createdFrom = useRef<PlacedArea[]>([])

  async function remember(completed: number) {
    if (completed > 0) {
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

  async function addDrafts() {
    const existing = await addCards(newWords)
    return new Map(
      existing.map((card) => [
        card.id,
        `Card ${card.id} already exists in source ${card.sourceId}`,
      ])
    )
  }

  function create() {
    setIsCreating(true)
    setIsRemembering(true)
    createdFrom.current = confirmed
      .filter(({ words }) => words !== null)
      .flatMap(({ areas }) => areas)
    void start(
      newWords.map(({ word, translation }) => ({
        id: translation.cardId,
        name: word,
      })),
      addDrafts
    )
  }

  return { progress, close, create, isCreating, isRemembering }
}
