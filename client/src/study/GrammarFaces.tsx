import { Fragment, useId } from "react"
import type { GrammarStudyCard } from "./api"
import { sentenceParts } from "./gaps"

/**
 * A grammar card's face: its grammar topic as a label at the top, its hint,
 * and the chosen sentence's Hungarian translation above its German sentence;
 * a part the card lacks is left out. On the front each gap of the sentence
 * is a blank as wide as its words, which are neither shown nor announced;
 * once `revealed`, the words fill their gaps, highlighted. A card without a
 * chosen sentence shows neither the sentence nor its translation.
 */
export function GrammarFaces({
  card,
  revealed,
}: {
  card: GrammarStudyCard
  revealed: boolean
}) {
  const id = useId()
  const example = card.example
  const labels = [
    {
      term: "Grammar topic",
      value: card.grammarTopic,
      className: "truncate text-sm font-medium text-muted-foreground",
    },
    { term: "Hint", value: card.hint, className: "text-base italic" },
    {
      term: "Hungarian translation",
      value: example?.hungarian,
      className: "text-lg",
    },
  ].filter((label) => label.value)

  return (
    <div className="flex flex-col gap-3 p-6">
      {labels.length > 0 && (
        <dl className="flex flex-col gap-2">
          {labels.map(({ term, value, className }, index) => (
            // Each label is a group named by its term, so assistive
            // technology announces the value under that name.
            <div
              key={term}
              role="group"
              aria-labelledby={`${id}-${index}`}
              className="min-w-0"
            >
              <dt className="sr-only" id={`${id}-${index}`}>
                {term}
              </dt>
              <dd className={className}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {example && (
        <p lang="de" className="text-2xl leading-relaxed font-medium">
          {sentenceParts(example.german).map(({ text, gap }, index) =>
            !gap ? (
              <Fragment key={index}>{text}</Fragment>
            ) : revealed ? (
              <mark
                key={index}
                className="rounded bg-accent px-1 font-semibold text-accent-foreground"
              >
                {text}
              </mark>
            ) : (
              <span
                key={index}
                role="img"
                aria-label="Gap"
                className="inline-block h-[1.1em] rounded-sm border-b-2 border-muted-foreground bg-accent align-text-bottom"
                style={{ width: `${text.length}ch` }}
              />
            )
          )}
        </p>
      )}
    </div>
  )
}
