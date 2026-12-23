import {
  CheckmarkCircle02Icon,
  MortarboardIcon,
  PlayIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { cn } from "cn"
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { notifySuccess } from "@/components/notifications"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { dueCountsKey } from "@/home/useDueCounts"
import { fetchApi } from "@/lib/api"
import { useDocumentTitle } from "@/lib/title"
import { sourcesKey, useSources } from "@/sources/useSources"
import { CardActions } from "./CardActions"
import { Confetti } from "./Confetti"
import { gradeCard, parseUtc, type Grade } from "./fsrs"
import { GradingButtons } from "./GradingButtons"
import { QueueDots } from "./QueueDots"
import { SessionStats } from "./SessionStats"
import { studyShortcut } from "./shortcuts"
import type { Card, StudySessionCard } from "./types"
import { VocabularyCard } from "./VocabularyCard"

type Wire<T> = Omit<T, "due" | "lastReview"> & {
  due: string
  lastReview: string | null
}
type WireSessionCard = Omit<StudySessionCard, "card"> & { card: Wire<Card> }

function sessionPath(sourceId: string) {
  return `/api/source/${encodeURIComponent(sourceId)}/study-session`
}

function currentCardKey(sourceId: string) {
  return ["study", sourceId, "current-card"]
}

/** The session's current card, or `null` when nothing is left (204). */
async function fetchCurrentCard(
  sourceId: string
): Promise<StudySessionCard | null> {
  const current = await fetchApi<WireSessionCard | undefined>(
    `${sessionPath(sourceId)}/current-card`
  )
  if (!current) return null
  const { card } = current
  return {
    ...current,
    card: {
      ...card,
      due: parseUtc(card.due),
      lastReview: card.lastReview ? parseUtc(card.lastReview) : null,
    },
  }
}

/** Whether the source has a study session of the caller's day (200, not 204). */
async function hasSessionOfDay(sourceId: string): Promise<boolean> {
  const session = await fetchApi<{ sessionId: string } | undefined>(
    sessionPath(sourceId)
  )
  return session !== undefined
}

async function startSession(queryClient: QueryClient, sourceId: string) {
  await fetchApi(sessionPath(sourceId), { method: "POST" })
  queryClient.removeQueries({ queryKey: currentCardKey(sourceId) })
  // Legacy's `refetchDueCounts()` and `refetchSources()` after the session starts.
  void queryClient.invalidateQueries({ queryKey: dueCountsKey })
  void queryClient.invalidateQueries({ queryKey: sourcesKey })
}

/**
 * Legacy `learn-card`: the start state, then the session's current card with
 * its reveal, grading and queue, or "All caught up!" when nothing is due.
 */
export function StudyPage({ sourceId }: { sourceId: string }) {
  useDocumentTitle("Study")
  const queryClient = useQueryClient()
  const [started, setStarted] = useState(false)
  const [isRevealed, setIsRevealed] = useState(false)
  // Legacy's `markedSuggestedKnownSourceId`: the page is remounted per source.
  const [markedSuggestedKnown, setMarkedSuggestedKnown] = useState(false)
  const shownAt = useRef<number | null>(null)
  const reviewDuration = useRef<number | null>(null)

  // Legacy checks on every visit and shows the placeholder until it knows:
  // `gcTime: 0` drops the answer when the page goes away.
  const check = useQuery({
    queryKey: ["study", sourceId, "session"],
    queryFn: () => hasSessionOfDay(sourceId),
    gcTime: 0,
    retry: false,
  })

  const start = useMutation({
    mutationFn: () => startSession(queryClient, sourceId),
    onSuccess: () => {
      setIsRevealed(false)
      reviewDuration.current = null
      setStarted(true)
    },
  })

  const current = useQuery({
    queryKey: currentCardKey(sourceId),
    queryFn: () => fetchCurrentCard(sourceId),
    enabled: started,
    // Every load is a new card for the review timer, as in legacy.
    structuralSharing: false,
  })
  const card = current.data?.card
  const isLoading = current.isFetching

  // Legacy times the review from each load of the current card.
  useEffect(() => {
    if (card) shownAt.current = Date.now()
  }, [card])

  /** Legacy `onCardProcessed()`, after grading or skipping a card. */
  function onCardProcessed() {
    setIsRevealed(false)
    shownAt.current = null
    reviewDuration.current = null
    void current.refetch()
    // Legacy's `refetchDueCounts()` and `refetchSources()` after each grading or skip.
    void queryClient.invalidateQueries({ queryKey: dueCountsKey })
    void queryClient.invalidateQueries({ queryKey: sourcesKey })
  }

  const grade = useMutation({
    mutationFn: ({ card, grade }: { card: Card; grade: Grade }) =>
      fetchApi(`/api/card/${encodeURIComponent(card.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...gradeCard(card, grade, new Date()),
          learningPartnerId: current.data?.learningPartnerId ?? null,
          reviewDuration: reviewDuration.current,
        }),
      }),
    onSuccess: onCardProcessed,
  })

  const skip = useMutation({
    mutationFn: (card: Card) =>
      fetchApi(
        `${sessionPath(sourceId)}/skip-card/${encodeURIComponent(card.id)}`,
        { method: "POST" }
      ),
    onSuccess: onCardProcessed,
  })

  function toggleReveal() {
    if (isLoading || grade.isPending || skip.isPending) return
    if (!isRevealed && shownAt.current !== null) {
      reviewDuration.current = Date.now() - shownAt.current
    }
    setIsRevealed(!isRevealed)
  }

  // Legacy's `document:keydown` listener: reveal and grade from the keyboard
  // or a remote, through the same paths as the click and the buttons.
  const onKeydown = useEffectEvent((event: KeyboardEvent) => {
    const isCardShown = card && !current.isError
    if (!isCardShown || isLoading || grade.isPending || skip.isPending) return
    const action = studyShortcut(event, isRevealed)
    if (!action) return
    event.preventDefault()
    if (action === "toggle") toggleReveal()
    else grade.mutate({ card, grade: action })
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeydown(event)
    document.addEventListener("keydown", listener)
    return () => document.removeEventListener("keydown", listener)
  }, [])

  if (!started && (check.isPending || start.isPending)) {
    return (
      <StudyContainer>
        <CardSurface>
          <CardSkeleton />
        </CardSurface>
      </StudyContainer>
    )
  }

  if (!started) {
    return (
      <StartState
        // A failed check counts as no session, as in legacy.
        existing={check.data === true}
        onStart={() => start.mutate()}
      />
    )
  }

  const hideGrading = !isRevealed || isLoading

  return (
    <StudyContainer>
      {current.isPending || isLoading ? (
        <CardSurface>
          <CardSkeleton />
        </CardSurface>
      ) : current.isError ? null : !card ? (
        <AllCaughtUp
          sourceId={sourceId}
          marked={markedSuggestedKnown}
          onMarked={() => setMarkedSuggestedKnown(true)}
        />
      ) : (
        <CardSurface onClick={toggleReveal}>
          {card.type === "vocabulary" && (
            <VocabularyCard card={card} isRevealed={isRevealed} />
          )}
        </CardSurface>
      )}
      <div className="grid w-full shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 md:grid-cols-[calc(55%+0.5rem)_minmax(0,1fr)_auto]">
        <QueueDots
          queue={current.data?.queue ?? []}
          activeId={card?.id}
          className="col-span-full row-start-2 md:col-span-1 md:col-start-1 md:row-start-1"
        />
        {card && (
          <>
            <GradingButtons
              className={cn(hideGrading && "invisible")}
              disabled={grade.isPending}
              onGrade={(value) => grade.mutate({ card, grade: value })}
            />
            <div className={cn("shrink-0", hideGrading && "invisible")}>
              <CardActions onSkip={() => skip.mutate(card)} />
            </div>
          </>
        )}
      </div>
    </StudyContainer>
  )
}

/** Legacy's start state: "Welcome back!" with today's session, else "Ready to study?". */
function StartState({
  existing,
  onStart,
}: {
  existing: boolean
  onStart: () => void
}) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-12 text-center text-muted-foreground">
      <HugeiconsIcon
        icon={MortarboardIcon}
        className="mb-6 size-16 opacity-60"
      />
      <h2 className="mb-4 text-[2rem] font-medium text-foreground">
        {existing ? "Welcome back!" : "Ready to study?"}
      </h2>
      <p className="mt-2 mb-6 max-w-[400px] text-lg/relaxed">
        {existing
          ? "You have an ongoing study session from today."
          : "Click start to begin your study session."}
      </p>
      <Button
        aria-label={existing ? "Continue study session" : "Start study session"}
        className="h-auto px-8 py-3 text-lg"
        onClick={onStart}
      >
        <HugeiconsIcon icon={PlayIcon} data-icon="inline-start" />
        {existing ? "Continue" : "Start"}
      </Button>
    </div>
  )
}

function StudyContainer({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto box-border flex h-full min-h-0 w-full max-w-[1200px] flex-1 flex-col gap-4 p-4">
      {children}
    </div>
  )
}

function CardSurface({
  children,
  onClick,
}: {
  children: ReactNode
  onClick?: () => void
}) {
  return (
    <div
      className="relative flex min-h-0 w-full flex-1 flex-col overflow-y-auto rounded-2xl bg-card text-card-foreground shadow-md transition-all duration-300 active:scale-[0.98]"
      onClick={onClick}
    >
      {children}
    </div>
  )
}

/** Legacy `learn-card-skeleton`: the card's shape while it loads. */
function CardSkeleton() {
  return (
    <div
      className="flex flex-1 flex-col md:min-h-0 md:flex-row"
      aria-hidden="true"
    >
      <div className="relative min-h-[min(10rem,25dvh)] w-full flex-1 md:min-h-0 md:w-[55%] md:flex-none">
        <Skeleton className="absolute inset-0 rounded-none" />
      </div>
      <div className="flex shrink-0 flex-col gap-4 p-4 md:flex-1">
        <div className="mt-6 flex flex-col items-center gap-2 md:mt-10">
          <Skeleton className="h-10 w-[200px]" />
          <Skeleton className="mt-4 h-6 w-20" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-[1.1rem] w-4/5" />
          <Skeleton className="h-[1.2rem] w-[90%]" />
        </div>
      </div>
    </div>
  )
}

function AllCaughtUp({
  sourceId,
  marked,
  onMarked,
}: {
  sourceId: string
  marked: boolean
  onMarked: () => void
}) {
  return (
    <>
      <Confetti />
      <div className="flex min-h-[400px] flex-[1_0_auto] flex-col items-center justify-center p-[clamp(1rem,4vw,3rem)] text-center text-muted-foreground">
        <HugeiconsIcon
          icon={MortarboardIcon}
          className="mb-6 size-16 opacity-60"
        />
        <h2 className="mb-4 text-[2rem] font-medium text-foreground">
          All caught up!
        </h2>
        <p className="my-2 max-w-[400px] text-lg/relaxed">
          No cards are due for review right now.
        </p>
        <p className="my-2 max-w-[400px] text-lg/relaxed">
          Great job keeping up with your studies! 🎉
        </p>
        {!marked && (
          <MarkSuggestedKnown sourceId={sourceId} onMarked={onMarked} />
        )}
        <SessionStats sourceId={sourceId} />
      </div>
    </>
  )
}

function words(count: number) {
  return `${count} ${count === 1 ? "word" : "words"}`
}

/** Legacy `markSuggestedCardsAsKnown()`: the fresh ids, then mark them when there are any. */
async function markSuggestedKnown(sourceId: string): Promise<string[]> {
  const ids = await fetchApi<string[]>(
    `/api/source/${encodeURIComponent(sourceId)}/card-ids?suggestedKnown=true`
  )
  if (ids.length > 0) {
    await fetchApi("/api/cards/mark-known", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ids),
    })
  }
  return ids
}

/**
 * Legacy's "Mark N words as known" on "All caught up!": N is the source
 * list's suggested-known count, hidden while the list (re)loads and when 0.
 */
function MarkSuggestedKnown({
  sourceId,
  onMarked,
}: {
  sourceId: string
  onMarked: () => void
}) {
  const queryClient = useQueryClient()
  const sources = useSources()
  const mark = useMutation({
    mutationFn: () => markSuggestedKnown(sourceId),
    onSuccess: (ids) => {
      onMarked()
      void queryClient.invalidateQueries({ queryKey: sourcesKey })
      void queryClient.invalidateQueries({ queryKey: dueCountsKey })
      if (ids.length > 0) notifySuccess(`${words(ids.length)} marked as known`)
    },
  })

  const count = sources.isFetching
    ? undefined
    : sources.data?.find(({ id }) => id === sourceId)?.suggestedKnownCardCount
  if (!count) return null

  return (
    <Button
      className="mt-6 h-auto min-h-12 max-w-full shrink-0 bg-success py-3 whitespace-normal text-success-foreground hover:bg-success-active"
      disabled={mark.isPending}
      onClick={() => mark.mutate()}
    >
      <HugeiconsIcon icon={CheckmarkCircle02Icon} data-icon="inline-start" />
      Mark {words(count)} as known
    </Button>
  )
}
