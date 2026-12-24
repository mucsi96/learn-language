import { useState } from "react"
import { Separator } from "@/components/ui/separator"
import type { StudyCard } from "./api"

/**
 * A simple card: its category and topic when it has them, then the question.
 * Clicking it reveals the answer below a line, and clicking again hides it.
 * Every card starts with its answer hidden.
 */
export function Flashcard({ card }: { card: StudyCard }) {
  const [revealed, setRevealed] = useState(false)
  const labels = [
    { term: "Category", value: card.category },
    { term: "Topic", value: card.topic },
  ].filter((label) => label.value)

  return (
    <section
      aria-label="Flashcard"
      onClick={() => setRevealed((shown) => !shown)}
      className="flex min-h-48 cursor-pointer flex-col gap-4 rounded-xl border bg-card p-6 text-card-foreground shadow-sm"
    >
      {labels.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {labels.map(({ term, value }) => (
            <div key={term} className="flex gap-2">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-lg break-words whitespace-pre-wrap">
        {card.frontText}
      </p>
      {revealed && (
        <>
          <Separator />
          <p className="text-lg break-words whitespace-pre-wrap">
            {card.backText}
          </p>
        </>
      )}
    </section>
  )
}
