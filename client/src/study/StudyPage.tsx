import { useRef, useState } from "react"
import { MoreVerticalIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { cardPagePath } from "@/cards/api"
import { navigate } from "@/lib/location"
import { pageTitle } from "@/lib/title"
import { cn } from "@/lib/utils"
import {
  type Grade,
  type QueuedCard,
  type StudyCard,
  useFlagCard,
  useGradeCard,
  useNextCard,
  useSkipCard,
  useStartSession,
  useTodaySession,
} from "./api"
import { Flashcard, flashcardHeight } from "./Flashcard"
import { StudyQueue } from "./StudyQueue"
import { TurnIndicator } from "./turn"
import { useStudyKeys } from "./studyKeys"

/**
 * A source's study page. Studying starts or continues the source's session
 * of the learner's day only when the learner asks for it, so every visit
 * first offers it; the address stays the same throughout.
 */
export function StudyPage({ sourceId }: { sourceId: string }) {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const todaySession = useTodaySession(sourceId)
  const startSession = useStartSession(sourceId)

  const content = () => {
    if (sessionId !== null) {
      return (
        <>
          <h1 className="sr-only">Study</h1>
          <StudySession sourceId={sourceId} sessionId={sessionId} />
        </>
      )
    }
    if (todaySession.isPending || startSession.isPending) {
      return (
        <>
          <h1 className="sr-only">Study</h1>
          <LoadingCard />
        </>
      )
    }
    // A failure is reported as a notification; there is nothing to offer.
    if (todaySession.data === undefined) return null
    const session = todaySession.data
    if (session === null) {
      return (
        <Invitation
          title="Ready to study?"
          text="Click start to begin your study session."
          action="Start study session"
          onAction={() =>
            startSession.mutate(undefined, {
              onSuccess: ({ id }) => setSessionId(id),
            })
          }
        />
      )
    }
    return (
      <Invitation
        title="Welcome back!"
        text="You have an ongoing study session from today."
        action="Continue study session"
        onAction={() => setSessionId(session.id)}
      />
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <title>{pageTitle("Study")}</title>
      {content()}
    </section>
  )
}

/** What the page offers before studying: a heading, a line and one button. */
function Invitation({
  title,
  text,
  action,
  onAction,
}: {
  title: string
  text: string
  action: string
  onAction: () => void
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        {title}
      </h1>
      <p className="text-muted-foreground">{text}</p>
      <Button size="lg" onClick={onAction}>
        {action}
      </Button>
    </div>
  )
}

/**
 * The card to study now with the grading area below it, or what to show
 * instead. The grading area's buttons and dots share a row from tablets up; on
 * phones the dots come below. The buttons' row keeps its height while the
 * answer is hidden, so revealing it doesn't move the dots. While the next card
 * is fetched, the placeholder takes only the card's place.
 */
function StudySession({
  sourceId,
  sessionId,
}: {
  sourceId: string
  sessionId: string
}) {
  const { data: card, isPending } = useNextCard(sourceId, sessionId)
  // The last known queue, so the dots stay while the next card is fetched.
  const [queue, setQueue] = useState<QueuedCard[]>()
  if (card && card.queue !== queue) setQueue(card.queue)

  if (card === null) return <AllCaughtUp />
  // A grading fetches the next card afresh, which shows the placeholder in
  // between, so every card shown, even the same one again, starts a new turn.
  // A failure is reported as a notification; there is no card to show.
  return (
    <div className="grid grid-cols-1 grid-rows-[auto_minmax(--spacing(10),auto)] gap-6 md:grid-cols-2">
      {isPending && <LoadingCard className="col-span-full" />}
      {card?.turn && <TurnIndicator turn={card.turn} />}
      {card && (
        <StudyTurn
          key={card.id}
          sourceId={sourceId}
          sessionId={sessionId}
          card={card}
        />
      )}
      {queue && (
        <StudyQueue
          queue={queue}
          className="row-start-3 self-center md:col-start-1 md:row-start-2"
        />
      )}
    </div>
  )
}

/**
 * One showing of a card, laid out by the session's grid: it starts hidden, and
 * once revealed it can be graded, skipped, flagged, unflagged or opened for
 * editing. Flagging keeps the turn; a failed grading, skip or flagging leaves
 * it as it was, to try again.
 */
function StudyTurn({
  sourceId,
  sessionId,
  card,
}: {
  sourceId: string
  sessionId: string
  card: StudyCard
}) {
  const [revealed, setRevealed] = useState(false)
  // The time to reveal runs from the card being shown to its last reveal.
  const [shownAt] = useState(() => Date.now())
  const revealedAt = useRef(shownAt)
  const gradeCard = useGradeCard(sourceId, sessionId)
  const skipCard = useSkipCard(sourceId, sessionId)
  const flagCard = useFlagCard(sourceId, sessionId)
  const busy = gradeCard.isPending || skipCard.isPending
  // A second key can arrive before `busy` is rendered, so a pending grading
  // is also tracked here, to grade the card at most once.
  const grading = useRef(false)
  const grade = (grade: Grade) => {
    if (grading.current) return
    grading.current = true
    gradeCard.mutate(
      {
        cardId: card.id,
        grade,
        revealDurationMs: Math.max(0, revealedAt.current - shownAt),
      },
      { onSettled: () => (grading.current = false) }
    )
  }
  const toggle = () => {
    if (!revealed) revealedAt.current = Date.now()
    setRevealed(!revealed)
  }
  useStudyKeys({
    enabled: !busy,
    revealed,
    onToggle: toggle,
    onGrade: grade,
  })

  return (
    <>
      <Flashcard card={card} revealed={revealed} onToggle={toggle} />
      {revealed && (
        <div className="row-start-2 flex gap-3 sm:justify-center md:col-start-2 md:justify-end">
          <Button
            variant="destructive"
            size="lg"
            className="flex-1 sm:flex-none"
            disabled={busy}
            onClick={() => grade("INCORRECT")}
          >
            Incorrect
          </Button>
          <Button
            size="lg"
            className="flex-1 sm:flex-none"
            disabled={busy}
            onClick={() => grade("CORRECT")}
          >
            Correct
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={busy}
              render={
                <Button
                  variant="outline"
                  size="icon-lg"
                  aria-label="Card actions"
                />
              }
            >
              <HugeiconsIcon icon={MoreVerticalIcon} strokeWidth={2} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              <DropdownMenuItem
                disabled={busy}
                onClick={() => skipCard.mutate(card.id)}
              >
                Skip Card
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={busy || flagCard.isPending}
                onClick={() =>
                  flagCard.mutate({ id: card.id, flagged: !card.flagged })
                }
              >
                {card.flagged ? "Remove Flag" : "Flag Card"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate(cardPagePath(sourceId, card.id))}
              >
                Edit Card
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </>
  )
}

function LoadingCard({ className }: { className?: string }) {
  return (
    <div role="status" aria-label="Loading card" className={className}>
      <div
        className={cn(flashcardHeight, "animate-pulse rounded-xl bg-muted")}
      />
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
