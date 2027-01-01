import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useDraftCompletion } from "@/cards/draft-completion"
import { refreshSourceCards, useAddWordCards } from "./api"
import type { NewWord } from "./found-words"

/**
 * Creates a card of the source for each of its `newWords`: `create` adds them
 * all as drafts and then completes them. A word whose card is there by then
 * fails. `progress` tells how far each card is until `close`, and `isCreating`
 * is true until the source's cards are read again, so that `newWords` are up to
 * date.
 */
export function useCardCreation(sourceId: string, newWords: NewWord[]) {
  const queryClient = useQueryClient()
  const { mutateAsync: addCards } = useAddWordCards(sourceId)
  const [isCreating, setIsCreating] = useState(false)
  const { progress, start, close } = useDraftCompletion(sourceId, async () => {
    await refreshSourceCards(queryClient, sourceId)
    setIsCreating(false)
  })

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
    void start(
      newWords.map(({ word, translation }) => ({
        id: translation.cardId,
        name: word,
      })),
      addDrafts
    )
  }

  return { progress, close, create, isCreating }
}
