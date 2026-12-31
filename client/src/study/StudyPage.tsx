import { type ReactNode, useRef, useState } from "react"
import { MoreVerticalIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CardChat } from "@/card-tutor/CardChat"
import { VoiceSelectionDialog } from "@/card-voices/VoiceSelectionDialog"
import { cardPagePath } from "@/cards/api"
import { navigate } from "@/lib/location"
import { useAudioOutput } from "@/lib/sound"
import { pageTitle } from "@/lib/title"
import { type AiLanguage, useSource } from "@/sources/api"
import { useStudyFrontAudio } from "@/voices/front-audio"
import { AllCaughtUp } from "./AllCaughtUp"
import {
  type Grade,
  type NextCard,
  type OpenedSession,
  type QueuedCard,
  useFlagCard,
  useGradeCard,
  useNextCard,
  useOpenSession,
  useSaveCardVoices,
  useSkipCard,
  useTodaySession,
} from "./api"
import { useCardReading } from "./card-reading"
import { ExportStruggledCards } from "./ExportStruggledCards"
import { Flashcard } from "./Flashcard"
import { NewCardsPreview } from "./NewCardsPreview"
import { StudyQueue } from "./StudyQueue"
import { TurnIndicator } from "./turn"
import { useStudyKeys } from "./studyKeys"

/**
 * A source's study page. Studying starts or continues the source's session
 * of the learner's day only when the learner asks for it, so every visit
 * first offers it; the address stays the same throughout. The session's new
 * cards are previewed first when the source asks for it. `onSessionOpen` is
 * called when studying the session begins, so after the preview.
 */
export function StudyPage({
  sourceId,
  onSessionOpen,
}: {
  sourceId: string
  onSessionOpen: () => void
}) {
  // Its new cards are the ones still to be previewed before studying.
  const [opened, setOpened] = useState<OpenedSession | null>(null)
  const todaySession = useTodaySession(sourceId)
  const openSession = useOpenSession(sourceId)
  // Called in each click that leads to a card, so that phones let it be heard.
  const audioOutput = useAudioOutput()
  const show = (session: OpenedSession) => {
    setOpened(session)
    if (session.newCards.length === 0) onSessionOpen()
  }

  const content = () => {
    if (opened !== null) {
      return opened.newCards.length > 0 ? (
        <NewCardsPreview
          cards={opened.newCards}
          onContinue={() => {
            audioOutput()
            show({ ...opened, newCards: [] })
          }}
        />
      ) : (
        <>
          <h1 className="sr-only">Study</h1>
          <StudySession
            sourceId={sourceId}
            sessionId={opened.sessionId}
            audioOutput={audioOutput}
          />
        </>
      )
    }
    if (todaySession.isPending || openSession.isPending) {
      return (
        <>
          <h1 className="sr-only">Study</h1>
          <StudyLayout>
            <LoadingCard />
          </StudyLayout>
        </>
      )
    }
    // A failure is reported as a notification; there is nothing to offer.
    if (todaySession.data === undefined) return null
    const session = todaySession.data
    const open = () => {
      audioOutput()
      openSession.mutate(session, { onSuccess: show })
    }
    if (session === null) {
      return (
        <Invitation
          title="Ready to study?"
          text="Click start to begin your study session."
          action="Start study session"
          onAction={open}
        />
      )
    }
    return (
      <Invitation
        title="Welcome back!"
        text="You have an ongoing study session from today."
        action="Continue study session"
        onAction={open}
      >
        <ExportStruggledCards sourceId={sourceId} sessionId={session.id} />
      </Invitation>
    )
  }

  return (
    <>
      <title>{pageTitle("Study")}</title>
      {content()}
    </>
  )
}

/**
 * The card with the grading controls below it, filling the page. From tablets
 * up the dots and the buttons share a row; on phones the dots come below the
 * buttons. The controls' rows have fixed heights, so the card has the same size
 * and everything keeps its place while the answer is hidden, the next card is
 * fetched or the queue shrinks.
 */
function StudyLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid h-full w-full max-w-300 grid-cols-1 grid-rows-[minmax(0,1fr)_--spacing(11)_--spacing(9)] gap-x-2 gap-y-4 p-4 md:grid-cols-[calc(55%+--spacing(2))_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)_--spacing(12)]">
      {children}
    </div>
  )
}

/** The centred column of what the page shows when no card is studied. */
function StudyColumn({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 p-6">{children}</div>
  )
}

/**
 * What the page offers before studying: a heading, a line and one button, with
 * `children` below it.
 */
function Invitation({
  title,
  text,
  action,
  onAction,
  children,
}: {
  title: string
  text: string
  action: string
  onAction: () => void
  children?: ReactNode
}) {
  return (
    <StudyColumn>
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          {title}
        </h1>
        <p className="text-muted-foreground">{text}</p>
        <Button size="lg" onClick={onAction}>
          {action}
        </Button>
        {children}
      </div>
    </StudyColumn>
  )
}

/**
 * The card to study now with the grading controls below it, or what to show
 * instead. While the next card is fetched, the placeholder takes only the
 * card's place.
 */
function StudySession({
  sourceId,
  sessionId,
  audioOutput,
}: {
  sourceId: string
  sessionId: string
  audioOutput: () => AudioContext
}) {
  const { data: card, isPending } = useNextCard(sourceId, sessionId)
  const { data: source } = useSource(sourceId)
  const frontAudio = useStudyFrontAudio()
  // The last known queue, so the dots stay while the next card is fetched.
  const [queue, setQueue] = useState<QueuedCard[]>()
  if (card && card.queue !== queue) setQueue(card.queue)

  if (card === null)
    return (
      <StudyColumn>
        <AllCaughtUp sourceId={sourceId} sessionId={sessionId} />
      </StudyColumn>
    )
  // A grading fetches the next card afresh, which shows the placeholder in
  // between, so every card shown, even the same one again, starts a new turn.
  // A failure is reported as a notification; there is no card to show.
  return (
    <StudyLayout>
      {isPending && <LoadingCard />}
      {card?.turn && <TurnIndicator turn={card.turn} />}
      {card && (
        <StudyTurn
          key={card.id}
          sourceId={sourceId}
          sessionId={sessionId}
          card={card}
          aiLanguage={source?.aiLanguage}
          frontAudio={frontAudio}
          audioOutput={audioOutput}
        />
      )}
      {queue && (
        <StudyQueue
          queue={queue}
          className="row-start-3 md:col-start-1 md:row-start-2 md:max-h-full md:self-center"
        />
      )}
    </StudyLayout>
  )
}

/**
 * One showing of a card, laid out by `StudyLayout`: it starts hidden, and
 * once revealed it can be graded, skipped, flagged, unflagged, asked about or
 * opened for editing, and other voices can be chosen to read it. Flagging,
 * asking and comparing voices keep the turn, saving the chosen ones ends it; a
 * failed grading, skip, flagging or saving leaves it as it was, to try again. The card is read aloud until the turn is over, its front
 * only while `frontAudio` is known to be on. It cannot be asked about before
 * `aiLanguage`, the AI interaction language of its source, is known.
 */
function StudyTurn({
  sourceId,
  sessionId,
  card,
  aiLanguage,
  frontAudio,
  audioOutput,
}: {
  sourceId: string
  sessionId: string
  card: NextCard
  aiLanguage?: AiLanguage
  frontAudio: boolean | undefined
  audioOutput: () => AudioContext
}) {
  const [revealed, setRevealed] = useState(false)
  const { silence } = useCardReading({
    audio: card.audio,
    revealed,
    frontAudio,
    output: audioOutput,
  })
  const [dialog, setDialog] = useState<"chat" | "voices" | null>(null)
  // The time to reveal runs from the card being shown to its last reveal.
  const [shownAt] = useState(() => Date.now())
  const revealedAt = useRef(shownAt)
  const gradeCard = useGradeCard(sourceId, sessionId)
  const skipCard = useSkipCard(sourceId, sessionId)
  const flagCard = useFlagCard(sourceId, sessionId)
  const saveVoices = useSaveCardVoices(sourceId, sessionId)
  const busy = gradeCard.isPending || skipCard.isPending || saveVoices.isPending
  // A second key can arrive before `busy` is rendered, so a pending grading
  // is also tracked here, to grade the card at most once.
  const grading = useRef(false)
  const grade = (grade: Grade) => {
    if (grading.current) return
    grading.current = true
    gradeCard.mutate(
      {
        card,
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
    // The keys work on the whole page, so also behind a dialog.
    enabled: !busy && dialog === null,
    revealed,
    onToggle: toggle,
    onGrade: grade,
  })

  return (
    <>
      <Flashcard
        sourceId={sourceId}
        card={card}
        revealed={revealed}
        onToggle={toggle}
      />
      {revealed && (
        <div className="row-start-2 flex gap-3 md:col-start-2">
          <Button
            variant="destructive"
            size="lg"
            className="h-11 min-w-0 flex-1 md:h-12"
            disabled={busy}
            onClick={() => grade("INCORRECT")}
          >
            Incorrect
          </Button>
          <Button
            size="lg"
            className="h-11 min-w-0 flex-1 md:h-12"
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
                  className="size-11 md:size-12"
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
              {card.hasSpokenText && (
                <DropdownMenuItem
                  disabled={busy}
                  onClick={() => setDialog("voices")}
                >
                  Voice Selection
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                disabled={busy || flagCard.isPending}
                onClick={() =>
                  flagCard.mutate({ id: card.id, flagged: !card.flagged })
                }
              >
                {card.flagged ? "Remove Flag" : "Flag Card"}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={busy || aiLanguage === undefined}
                onClick={() => setDialog("chat")}
              >
                Ask AI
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
      {dialog === "chat" && aiLanguage !== undefined && (
        <CardChat
          sourceId={sourceId}
          card={card}
          language={aiLanguage}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "voices" && (
        <VoiceSelectionDialog
          sourceId={sourceId}
          cardId={card.id}
          audioOutput={audioOutput}
          onHear={silence}
          onSave={(choice) => {
            setDialog(null)
            saveVoices.mutate({ cardId: card.id, choice })
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}

function LoadingCard() {
  return (
    <div
      role="status"
      aria-label="Loading card"
      className="col-span-full animate-pulse rounded-xl bg-muted"
    />
  )
}
