import { Fragment, useId } from "react"
import type { GrammarStudyCard } from "./api"
import { sentenceParts } from "./gaps"

/**
 * A grammar card's face: its grammar topic as a label at the top, and in the
 * middle of the rest its hint and the chosen sentence's Hungarian translation
 * above its German sentence; a part the card lacks is left out. On the front
 * each gap of the sentence is a blank as wide as its words, but never wider
 * than the card, and the words are neither shown nor announced; once
 * `revealed`, the words fill their gaps, highlighted. A card without a chosen
 * sentence shows neither the sentence nor its translation.
 */
export function GrammarFaces({
  card,
  revealed,
}: {
  card: GrammarStudyCard
  revealed: boolean
}) {
  const example = card.example

  return (
    <div className="flex min-h-full flex-col gap-3 p-6 text-center">
      {card.grammarTopic && (
        <dl>
          <Label
            term="Grammar topic"
            value={card.grammarTopic}
            className="truncate text-sm font-medium text-muted-foreground"
          />
        </dl>
      )}
      {/* Auto margins centre a short text and, unlike justify-content, never
          push the top of a long one out of reach. */}
      <div className="my-auto flex flex-col gap-3">
        {(card.hint || example?.hungarian) && (
          <dl className="flex flex-col gap-2">
            {card.hint && (
              <Label
                term="Hint"
                value={card.hint}
                className="text-base italic"
              />
            )}
            {example?.hungarian && (
              <Label
                term="Hungarian translation"
                value={example.hungarian}
                className="text-lg"
              />
            )}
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
                  className="inline-block h-[1.1em] max-w-full rounded-sm border-b-2 border-muted-foreground bg-accent align-text-bottom"
                  style={{ width: `${text.length}ch` }}
                />
              )
            )}
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * A value of the card under its visually hidden `term`. It is a group named by
 * the term, so assistive technology announces the value under that name.
 */
function Label({
  term,
  value,
  className,
}: {
  term: string
  value: string
  className: string
}) {
  const id = useId()

  return (
    <div role="group" aria-labelledby={id}>
      <dt className="sr-only" id={id}>
        {term}
      </dt>
      <dd className={className}>{value}</dd>
    </div>
  )
}
