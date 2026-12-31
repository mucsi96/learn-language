import { useState } from "react"
import { onFinishedEntry } from "@/components/finished-entry"
import { Input } from "@/components/ui/input"

/**
 * The field "Page" with the number of the page shown. A finished entry goes to
 * that page, or to the first or last one when it is outside the PDF; an empty
 * one goes to page 1. `pageCount` is unknown until a page has been read.
 */
export function PageField({
  page,
  pageCount = Number.MAX_SAFE_INTEGER,
  onGoTo,
}: {
  page: number
  pageCount?: number
  onGoTo: (page: number) => void
}) {
  // What is being typed, until it is finished.
  const [draft, setDraft] = useState<string | null>(null)

  const finishEntry = (entered: number) => {
    setDraft(null)
    // An empty entry is NaN, which becomes 0 here.
    const wholeNumber = Math.trunc(entered || 0)
    const target = Math.min(Math.max(wholeNumber, 1), pageCount)
    if (target !== page) onGoTo(target)
  }

  return (
    <Input
      ref={onFinishedEntry(finishEntry)}
      type="number"
      min={1}
      max={pageCount}
      inputMode="numeric"
      aria-label="Page"
      value={draft ?? String(page)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => setDraft(null)}
      className="w-20"
    />
  )
}
