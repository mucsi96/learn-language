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
import { type Exchange, useAskAboutCard } from "./api"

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
 * A chat with the AI about `card`, one question at a time. It is rendered only
 * while it is open: the conversation is kept nowhere else, so closing forgets
 * it, along with an answer still awaited.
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
  const field = useRef<HTMLInputElement>(null)
  const question = text.trim()
  const { lang, card: anyCard, hint } = texts[language]
  const heading = germanHeading(card)

  // The field loses the focus while it is disabled.
  const answeredOrFailed = askAboutCard.isSuccess || askAboutCard.isError
  useEffect(() => {
    if (answeredOrFailed) field.current?.focus()
  }, [answeredOrFailed])

  // Also once the wait begins, as its indicator then makes room below the question.
  const lastQuestion = useRef<HTMLElement>(null)
  useEffect(() => {
    lastQuestion.current?.scrollIntoView({ block: "start" })
  }, [exchanges, askAboutCard.isPending])

  const send = (event: FormEvent) => {
    event.preventDefault()
    setExchanges([...exchanges, { question, answer: null }])
    setText("")
    // A failure is reported as a notification; its question stays unanswered.
    askAboutCard.mutate(
      { question, earlier: exchanges },
      {
        onSuccess: ({ answer }) =>
          setExchanges([...exchanges, { question, answer }]),
      }
    )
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
          {askAboutCard.isPending && (
            <Spinner
              aria-label="Generating answer"
              className="m-2 size-5 shrink-0"
            />
          )}
        </div>
        {/* Below each other on phones, where the hint needs the whole width. */}
        <form onSubmit={send} className="flex flex-col gap-2 sm:flex-row">
          <Input
            ref={field}
            aria-label="Ask a question"
            placeholder={hint}
            autoComplete="off"
            className="h-10"
            value={text}
            disabled={askAboutCard.isPending}
            onChange={(event) => setText(event.target.value)}
          />
          <Button
            type="submit"
            disabled={askAboutCard.isPending || question === ""}
          >
            Send
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
