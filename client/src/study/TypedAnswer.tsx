import {
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { isPlainPress } from "./studyKeys"

/** The typography of a code block on the flashcard. */
const codeTypography = "font-mono text-sm leading-normal font-normal"

/**
 * The learner's own answer to a card: a field to type it into, where Enter calls
 * `onReveal`, and once `revealed` the typed text, or nothing when it is blank.
 * Without `checkAvailable` a notice with that text tells that it is not checked.
 * The text is kept as long as the card stays shown.
 */
export function TypedAnswer({
  revealed,
  checkAvailable,
  onReveal,
}: {
  revealed: boolean
  checkAvailable: boolean
  onReveal: () => void
}) {
  const [text, setText] = useState("")

  if (!revealed)
    return <AnswerField text={text} onChange={setText} onEnter={onReveal} />
  if (text.trim() === "") return null
  return <ShownAnswer text={text} checkAvailable={checkAvailable} />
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

function ShownAnswer({
  text,
  checkAvailable,
}: {
  text: string
  checkAvailable: boolean
}) {
  const id = useId()

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <span id={id} className="text-sm leading-none font-medium">
        Your answer
      </span>
      <p className={`${codeTypography} wrap-anywhere whitespace-pre-wrap`}>
        {text}
      </p>
      {!checkAvailable && (
        <p role="alert" className="text-sm text-muted-foreground">
          Could not check your answer.
        </p>
      )}
    </div>
  )
}
