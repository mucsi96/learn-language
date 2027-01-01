import { useRef } from "react"
import { flushSync } from "react-dom"
import { CompletionDialog } from "@/cards/CompletionDialog"
import { BottomDock } from "./BottomDock"
import { DuplicatesDialog } from "./DuplicatesDialog"
import { ExtractedItems } from "./ExtractedItems"
import { GrammarTopicDialog } from "./GrammarTopicDialog"
import { SelectionBar } from "./SelectionBar"
import type { useCardMaking } from "./useCardMaking"

/**
 * What leads from the areas selected on a source's pages to their cards, by the
 * `steps` of `useCardMaking`. It is for the areas of all pages, so a page viewer
 * has it at its end, also while no page is shown.
 */
export function CardMakingSteps({
  steps: {
    selection,
    extractedItems,
    duplicateReview,
    topicChoice,
    completion,
  },
}: {
  steps: ReturnType<typeof useCardMaking>["steps"]
}) {
  const dock = useRef<HTMLDivElement>(null)
  function removeItem(cardId: string) {
    // At once, as the chip's menu keeps the focus to itself until it is gone.
    flushSync(() => extractedItems.onRemove(cardId))
    // The keyboard must not start again at the top when the chip that had the focus
    // is gone. The learner may have moved on while the word was being saved.
    if (document.activeElement === document.body)
      dock.current?.focus({ preventScroll: true })
  }
  return (
    <>
      <BottomDock ref={dock}>
        <SelectionBar {...selection} />
        <ExtractedItems items={extractedItems.items} onRemove={removeItem} />
      </BottomDock>
      {duplicateReview && <DuplicatesDialog {...duplicateReview} />}
      {topicChoice && <GrammarTopicDialog {...topicChoice} />}
      {completion && <CompletionDialog {...completion} />}
    </>
  )
}
