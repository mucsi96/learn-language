import { useRef } from "react"
import { flushSync } from "react-dom"
import { CompletionDialog } from "@/cards/CompletionDialog"
import { DuplicatesDialog } from "./DuplicatesDialog"
import { ExtractedItems } from "./ExtractedItems"
import { GrammarTopicDialog } from "./GrammarTopicDialog"
import { SelectionBar } from "./SelectionBar"
import type { useCardMaking } from "./useCardMaking"

/**
 * What leads from the areas selected on a source's pages to their cards, by the
 * `steps` of `useCardMaking`. It is for the areas of all pages, so a page viewer
 * shows it below the page, also while no page is shown.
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
  const itemsArea = useRef<HTMLDivElement>(null)
  function removeItem(cardId: string) {
    // At once, as the chip's menu keeps the focus to itself until it is gone.
    flushSync(() => extractedItems.onRemove(cardId))
    // The keyboard must not start again at the top when the chip used is gone.
    itemsArea.current?.focus({ preventScroll: true })
  }
  return (
    <>
      {/* Always there, as it gets the focus also when the last chip is gone. */}
      <div
        ref={itemsArea}
        tabIndex={-1}
        className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ExtractedItems items={extractedItems.items} onRemove={removeItem} />
      </div>
      <SelectionBar {...selection} />
      {duplicateReview && <DuplicatesDialog {...duplicateReview} />}
      {topicChoice && <GrammarTopicDialog {...topicChoice} />}
      {completion && <CompletionDialog {...completion} />}
    </>
  )
}
