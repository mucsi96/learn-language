import { useState } from "react"
import { onFinishedEntry } from "@/components/finished-entry"
import { Input } from "@/components/ui/input"

/**
 * A field for a whole number of at least 0, named `name` for assistive
 * technology. A finished entry is saved without its decimals if it changes
 * `value`; an empty or negative one is dropped, and the field shows `value` again.
 */
export function NumberField({
  id,
  name,
  value,
  onSave,
}: {
  id?: string
  name: string
  value: number
  onSave: (value: number) => void
}) {
  // What is being typed, until it is finished.
  const [draft, setDraft] = useState<string | null>(null)

  const finishEntry = (entered: number) => {
    setDraft(null)
    // An empty or unreadable entry is NaN, which is not at least 0 either.
    if (!(entered >= 0)) return
    const wholeNumber = Math.trunc(entered)
    if (wholeNumber !== value) onSave(wholeNumber)
  }

  return (
    <Input
      ref={onFinishedEntry(finishEntry)}
      id={id}
      type="number"
      min={0}
      inputMode="numeric"
      aria-label={name}
      value={draft ?? String(value)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => setDraft(null)}
    />
  )
}
