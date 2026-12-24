import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { pageTitle } from "@/lib/title"
import { type Grade, type StudyCard, useGradeCard, useNextCard } from "./api"
import { Flashcard } from "./Flashcard"

/** A source's study page: a session starts when the learner asks for it. */
export function StudyPage({ sourceId }: { sourceId: string }) {
  const [started, setStarted] = useState(false)

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <title>{pageTitle("Study")}</title>
      {started ? (
        <>
          <h1 className="sr-only">Study</h1>
          <StudySession sourceId={sourceId} />
        </>
      ) : (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
            Ready to study?
          </h1>
          <p className="text-muted-foreground">
            Click start to begin your study session.
          </p>
          <Button size="lg" onClick={() => setStarted(true)}>
            Start study session
          </Button>
        </div>
      )}
    </section>
  )
}

/** The card to study now, or what to show instead. */
function StudySession({ sourceId }: { sourceId: string }) {
  const { data: card, isPending } = useNextCard(sourceId, true)

  if (isPending) return <LoadingCard />
  // A failure is reported as a notification; there is no card to show.
  if (card === undefined) return null
  if (card === null) return <AllCaughtUp />
  // A grading fetches the next card afresh, which shows the placeholder in
  // between, so every card shown, even the same one again, starts a new turn.
  return <StudyTurn key={card.id} sourceId={sourceId} card={card} />
}

/**
 * One showing of a card: it starts hidden, and once revealed it can be
 * graded. A failed grading leaves the turn as it was, to grade again.
 */
function StudyTurn({ sourceId, card }: { sourceId: string; card: StudyCard }) {
  const [revealed, setRevealed] = useState(false)
  // The time to reveal runs from the card being shown to its last reveal.
  const [shownAt] = useState(() => Date.now())
  const revealedAt = useRef(shownAt)
  const gradeCard = useGradeCard(sourceId)
  const grade = (grade: Grade) =>
    gradeCard.mutate({
      cardId: card.id,
      grade,
      revealDurationMs: Math.max(0, revealedAt.current - shownAt),
    })
  const toggle = () => {
    if (!revealed) revealedAt.current = Date.now()
    setRevealed(!revealed)
  }

  return (
    <>
      <Flashcard card={card} revealed={revealed} onToggle={toggle} />
      {revealed && (
        <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-center">
          <Button
            variant="destructive"
            size="lg"
            disabled={gradeCard.isPending}
            onClick={() => grade("INCORRECT")}
          >
            Incorrect
          </Button>
          <Button
            size="lg"
            disabled={gradeCard.isPending}
            onClick={() => grade("CORRECT")}
          >
            Correct
          </Button>
        </div>
      )}
    </>
  )
}

function LoadingCard() {
  return (
    <div role="status" aria-label="Loading card">
      <div className="min-h-48 animate-pulse rounded-xl bg-muted" />
    </div>
  )
}

function AllCaughtUp() {
  return (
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
  )
}
