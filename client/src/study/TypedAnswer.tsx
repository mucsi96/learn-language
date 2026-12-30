import { type KeyboardEvent, type MouseEvent, useId, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { isPlainPress } from "./studyKeys"

/** The typography of a code block on the flashcard. */
const codeTypography = "font-mono text-sm leading-normal font-normal"

/**
 * The learner's own answer to a card: a field to type it into, where Enter calls
 * `onReveal`, and once `revealed` the typed text, or nothing when it is blank.
 * The text is kept as long as the card stays shown.
 */
export function TypedAnswer({
  revealed,
  onReveal,
}: {
  revealed: boolean
  onReveal: () => void
}) {
  const [text, setText] = useState("")

  if (!revealed)
    return <AnswerField text={text} onChange={setText} onEnter={onReveal} />
  if (text.trim() === "") return null
  return <ShownAnswer text={text} />
}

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
  const onKeyDown = (event: KeyboardEvent) => {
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

function ShownAnswer({ text }: { text: string }) {
  const id = useId()

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <span id={id} className="text-sm leading-none font-medium">
        Your answer
      </span>
      <p className={`${codeTypography} wrap-anywhere whitespace-pre-wrap`}>
        {text}
      </p>
    </div>
  )
}
