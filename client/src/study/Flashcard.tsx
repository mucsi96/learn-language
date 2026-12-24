import type { StudyCard } from "./api"

/** A simple card's front: its category and topic when it has them, then the question. */
export function Flashcard({ card }: { card: StudyCard }) {
  const labels = [
    { term: "Category", value: card.category },
    { term: "Topic", value: card.topic },
  ].filter((label) => label.value)

  return (
    <section
      aria-label="Flashcard"
      className="flex min-h-48 flex-col gap-4 rounded-xl border bg-card p-6 text-card-foreground shadow-sm"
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
    </section>
  )
}
