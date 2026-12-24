import { Separator } from "@/components/ui/separator"
import type { StudyCard } from "./api"
import { Markdown } from "./Markdown"

/**
 * A simple card: its category and topic when it has them, then the question,
 * and once `revealed` the answer below a line. Clicking it asks to reveal or
 * hide the answer.
 */
export function Flashcard({
  card,
  revealed,
  onToggle,
}: {
  card: StudyCard
  revealed: boolean
  onToggle: () => void
}) {
  const labels = [
    { term: "Category", value: card.category },
    { term: "Topic", value: card.topic },
  ].filter((label) => label.value)

  return (
    <section
      aria-label="Flashcard"
      onClick={onToggle}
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
      <Markdown>{card.frontText}</Markdown>
      {revealed && (
        <>
          <Separator />
          <Markdown>{card.backText}</Markdown>
        </>
      )}
    </section>
  )
}
