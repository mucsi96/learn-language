import { Mic01Icon, StopIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { type FormEvent, Fragment, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import type { AiLanguage } from "@/sources/api"
import type { StudyCard } from "@/study/api"
import { Answer } from "./Answer"
import { type Exchange, useAskAboutCard, useTranscribe } from "./api"
import { useSpeechRecording } from "./useSpeechRecording"

/** The chat's own texts in each language the AI talks to the learner in. */
const texts: Record<AiLanguage, { lang: string; card: string; hint: string }> =
  {
    HUNGARIAN: {
      lang: "hu",
      card: "Kártya",
      hint: "Kérdezz valamit a kártyáról...",
    },
    ENGLISH: {
      lang: "en",
      card: "Card",
      hint: "Ask something about the card...",
    },
  }

/** What a card is about in German: its word or its grammar topic, if it has one. */
function germanHeading(card: StudyCard): string | undefined {
  switch (card.type) {
    case "VOCABULARY":
      return card.word.trim() || undefined
    case "GRAMMAR":
      return card.grammarTopic?.trim() || undefined
    default:
      return undefined
  }
}

/**
 * A chat with the AI about `card`, one typed or spoken question at a time. It
 * is rendered only while it is open: the conversation is kept nowhere else, so
 * closing forgets it, along with an answer still awaited.
 */
export function CardChat({
  sourceId,
  card,
  language,
  onClose,
}: {
  sourceId: string
  card: StudyCard
  language: AiLanguage
  onClose: () => void
}) {
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [text, setText] = useState("")
  const askAboutCard = useAskAboutCard(sourceId, card.id)
  const transcribe = useTranscribe()
  const recording = useSpeechRecording(askSpoken)
  const isRecording = recording.state === "recording"
  const waiting = transcribe.isPending || askAboutCard.isPending
  const field = useRef<HTMLInputElement>(null)
  const question = text.trim()
  const { lang, card: anyCard, hint } = texts[language]
  const heading = germanHeading(card)

  // The field loses the focus while it is disabled. After a spoken question it
  // stays without it, as it would open the keyboard of a phone.
  const lastWasTyped = useRef(false)
  const answeredOrFailed = askAboutCard.isSuccess || askAboutCard.isError
  useEffect(() => {
    if (answeredOrFailed && lastWasTyped.current) field.current?.focus()
  }, [answeredOrFailed])

  // Also once the wait begins, as its indicator then makes room below the question.
  const lastQuestion = useRef<HTMLElement>(null)
  useEffect(() => {
    lastQuestion.current?.scrollIntoView({ block: "start" })
  }, [exchanges, askAboutCard.isPending])

  // A spoken question is not there to scroll to before it is transcribed.
  const indicator = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (transcribe.isPending) indicator.current?.scrollIntoView()
  }, [transcribe.isPending])

  function ask(question: string) {
    setExchanges([...exchanges, { question, answer: null }])
    // A failure is reported as a notification; its question stays unanswered.
    askAboutCard.mutate(
      { question, earlier: exchanges },
      {
        onSuccess: ({ answer }) =>
          setExchanges([...exchanges, { question, answer }]),
      }
    )
  }

  function sendTyped(event: FormEvent) {
    event.preventDefault()
    lastWasTyped.current = true
    setText("")
    ask(question)
  }

  // The exchanges are still those of when the recording began: until it is
  // transcribed, nothing else can be asked.
  function askSpoken(speech: Blob) {
    transcribe.mutate(speech, {
      // Not called once the chat is closed.
      onSuccess: ({ text }) => {
        const spoken = text.trim()
        if (spoken === "") return
        lastWasTyped.current = false
        ask(spoken)
      },
    })
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        initialFocus={field}
        className="flex max-h-[calc(100svh-2rem)] min-h-[min(22rem,calc(100svh-2rem))] flex-col wrap-anywhere sm:max-w-lg"
      >
        <DialogHeader className="pr-8">
          <DialogTitle lang={heading ? "de" : lang}>
            {heading ?? anyCard}
          </DialogTitle>
        </DialogHeader>
        <div
          role="log"
          aria-label="Conversation"
          // Lets the keyboard scroll it.
          tabIndex={0}
          className="flex min-h-0 grow flex-col gap-3 overflow-y-auto rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {exchanges.map(({ question, answer }, index) => (
            <Fragment key={index}>
              <article
                ref={index === exchanges.length - 1 ? lastQuestion : undefined}
                aria-label="Question"
                className="max-w-[85%] self-end rounded-xl bg-primary px-3 py-2 text-primary-foreground"
              >
                {question}
              </article>
              {answer !== null && (
                <article
                  aria-label="Answer"
                  lang={lang}
                  className="max-w-[85%] self-start rounded-xl bg-secondary px-3 py-2 text-secondary-foreground"
                >
                  <Answer text={answer} />
                </article>
              )}
            </Fragment>
          ))}
          {waiting && (
            <Spinner
              ref={indicator}
              aria-label="Generating answer"
              className="m-2 size-5 shrink-0"
            />
          )}
        </div>
        {/* The field has its own row on phones, where the hint needs the whole width. */}
        <form onSubmit={sendTyped} className="flex flex-wrap gap-2">
          <Input
            ref={field}
            aria-label="Ask a question"
            placeholder={hint}
            autoComplete="off"
            className="h-10 sm:w-0 sm:grow"
            value={text}
            disabled={waiting}
            onChange={(event) => setText(event.target.value)}
          />
          {/* One button, so that the focus stays on it. */}
          <Button
            type="button"
            variant={isRecording ? "destructive" : "outline"}
            disabled={waiting || recording.state === "opening"}
            focusableWhenDisabled
            className="grow aria-disabled:opacity-50 sm:grow-0"
            onClick={isRecording ? recording.stop : recording.start}
          >
            <HugeiconsIcon
              icon={isRecording ? StopIcon : Mic01Icon}
              strokeWidth={2}
              aria-hidden
              data-icon="inline-start"
            />
            {isRecording ? "Stop recording" : "Speak"}
          </Button>
          <Button
            type="submit"
            disabled={waiting || recording.state !== "idle" || question === ""}
            className="grow sm:grow-0"
          >
            Send
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
