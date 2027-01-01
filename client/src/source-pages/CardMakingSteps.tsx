import { CompletionDialog } from "@/cards/CompletionDialog"
import { DuplicatesDialog } from "./DuplicatesDialog"
import { GrammarTopicDialog } from "./GrammarTopicDialog"
import { SelectionBar } from "./SelectionBar"
import type { useCardMaking } from "./useCardMaking"

/**
 * What leads from the areas selected on a source's pages to their cards, by the
 * `steps` of `useCardMaking`. It is for the areas of all pages, so a page viewer
 * shows it below the page, also while no page is shown.
 */
export function CardMakingSteps({
  steps: { selection, duplicateReview, topicChoice, completion },
}: {
  steps: ReturnType<typeof useCardMaking>["steps"]
}) {
  return (
    <>
      <SelectionBar {...selection} />
      {duplicateReview && <DuplicatesDialog {...duplicateReview} />}
      {topicChoice && <GrammarTopicDialog {...topicChoice} />}
      {completion && <CompletionDialog {...completion} />}
    </>
  )
}
