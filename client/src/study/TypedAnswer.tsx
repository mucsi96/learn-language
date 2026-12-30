import {
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { type SimpleStudyCard, useAnswerCheck } from "./api"
import { isPlainPress } from "./studyKeys"

/** The typography of a code block on the flashcard. */
const codeTypography = "font-mono text-sm leading-normal font-normal"

/**
 * The learner's own answer to a card of the source: a field to type it into, where
 * Enter calls `onReveal`, and once `revealed` the typed text with what AI says of
 * it, or nothing when it is blank. The text is kept as long as the card stays shown,
 * and every reveal has it checked anew.
 */
export function TypedAnswer({
  sourceId,
  card,
  revealed,
  onReveal,
}: {
  sourceId: string
  card: SimpleStudyCard
  revealed: boolean
  onReveal: () => void
}) {
  const [text, setText] = useState("")

  if (!revealed)
    return <AnswerField text={text} onChange={setText} onEnter={onReveal} />
  if (text.trim() === "") return null
  return <ShownAnswer sourceId={sourceId} card={card} text={text} />
}

/**
 * The field for the answer. It takes the focus when it appears, so the learner
 * can type at once.
 */
function AnswerField({
  text,
  onChange,
  onEnter,
}: {
  text: string
  onChange: (text: string) => void
  onEnter: () => void
}) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const input = field.current
    if (!input) return
    // A card with a long front still starts at its top.
    input.focus({ preventScroll: true })
    input.setSelectionRange(input.value.length, input.value.length)
  }, [])
  // A key held since before the field appeared, such as the one that graded the
  // last card, goes on repeating here. It types nothing.
  const pressed = useRef(false)
  const onKeyDown = (event: KeyboardEvent) => {
    if (!event.repeat) pressed.current = true
    if (!pressed.current) event.preventDefault()
    if (event.key !== "Enter" || !isPlainPress(event.nativeEvent)) return
    event.preventDefault()
    onEnter()
  }
  // A click anywhere else on the flashcard turns it over.
  const keepClick = (event: MouseEvent) => event.stopPropagation()

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="self-start" onClick={keepClick}>
        Your answer
      </Label>
      <Input
        ref={field}
        id={id}
        type="text"
        className={codeTypography}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onClick={keepClick}
      />
    </div>
  )
}

/**
 * The typed `text` with a tick when AI judges it right, or below it what is wrong,
 * or a notice when it cannot be checked. Until the verdict arrives, the text alone.
 */
function ShownAnswer({
  sourceId,
  card,
  text,
}: {
  sourceId: string
  card: SimpleStudyCard
  text: string
}) {
  const id = useId()
  const { data: verdict, isError } = useAnswerCheck({
    sourceId,
    cardId: card.id,
    answer: text,
    enabled: card.answerCheckAvailable,
  })

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <span id={id} className="text-sm leading-none font-medium">
        Your answer
      </span>
      <div className="flex gap-2">
        <p
          className={`${codeTypography} min-w-0 wrap-anywhere whitespace-pre-wrap`}
        >
          {text}
        </p>
        {/* There from the start, so that a tick is announced and moves nothing. */}
        <span role="status" className="size-5 shrink-0">
          {verdict?.correct && (
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              strokeWidth={2}
              role="img"
              aria-label="Correct answer"
              className="size-5 text-success-soft"
            />
          )}
        </span>
      </div>
      {verdict?.correct === false && (
        <p
          role="alert"
          className="text-sm wrap-anywhere whitespace-pre-wrap text-destructive-soft"
        >
          {verdict.explanation ??
            "Your answer does not match the expected answer."}
        </p>
      )}
      {!verdict && (isError || !card.answerCheckAvailable) && (
        <p role="alert" className="text-sm text-muted-foreground">
          Could not check your answer.
        </p>
      )}
    </div>
  )
}
