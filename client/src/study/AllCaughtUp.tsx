import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Confetti } from "./Confetti"

/** What the study page shows, and celebrates, when the session has no card left. */
export function AllCaughtUp() {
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
    </>
  )
}
