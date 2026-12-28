import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Confetti } from "./Confetti"
import { ExportStruggledCards } from "./ExportStruggledCards"
import { MarkSuggestedKnown } from "./MarkSuggestedKnown"
import { SessionStatistics } from "./SessionStatistics"

/**
 * What the study page shows, and celebrates, when the session has no card
 * left, with the words suggested to be marked as known, how the session went and
 * the export of its struggled cards.
 */
export function AllCaughtUp({
  sourceId,
  sessionId,
}: {
  sourceId: string
  sessionId: string
}) {
  return (
    <>
      <Confetti />
      <Empty>
        <EmptyHeader>
          <EmptyTitle>All caught up!</EmptyTitle>
          <EmptyDescription>
            No cards are due for review right now.
          </EmptyDescription>
          <EmptyDescription>
            Great job keeping up with your studies! 🎉
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
      <MarkSuggestedKnown sourceId={sourceId} className="h-12 self-center" />
      <SessionStatistics sourceId={sourceId} sessionId={sessionId} />
      <ExportStruggledCards
        sourceId={sourceId}
        sessionId={sessionId}
        className="h-12 self-center"
      />
    </>
  )
}
