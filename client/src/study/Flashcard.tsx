import { Markdown } from "@/components/markdown"
import { Separator } from "@/components/ui/separator"
import type { SimpleStudyCard, StudyCard } from "./api"
import { GrammarFaces } from "./GrammarFaces"
import { SentenceFaces } from "./SentenceFaces"
import { TypedAnswer } from "./TypedAnswer"
import { VocabularyFaces } from "./VocabularyFaces"

/**
 * The source's card being studied, its faces by its type: the question side, and
 * once `revealed` the answer side. Clicking it asks to reveal or hide the answer.
 * It fills the place it is given, whatever it shows; longer content scrolls
 * inside and long words wrap. Each face brings its own padding.
 */
export function Flashcard({
  sourceId,
  card,
  revealed,
  onToggle,
}: {
  sourceId: string
  card: StudyCard
  revealed: boolean
  onToggle: () => void
}) {
  return (
    <section
      aria-label="Flashcard"
      onClick={onToggle}
      className="relative col-span-full min-h-0 cursor-pointer overflow-y-auto rounded-xl bg-card break-words text-card-foreground ring-1 ring-border"
    >
      <Faces
        sourceId={sourceId}
        card={card}
        revealed={revealed}
        onReveal={onToggle}
      />
    </section>
  )
}

function Faces({
  sourceId,
  card,
  revealed,
  onReveal,
}: {
  sourceId: string
  card: StudyCard
  revealed: boolean
  onReveal: () => void
}) {
  switch (card.type) {
    case "SIMPLE":
      return (
        <SimpleFaces
          sourceId={sourceId}
          card={card}
          revealed={revealed}
          onReveal={onReveal}
        />
      )
    case "VOCABULARY":
      return <VocabularyFaces card={card} revealed={revealed} />
    case "SPEECH":
      return <SentenceFaces card={card} revealed={revealed} />
    case "GRAMMAR":
      return <GrammarFaces card={card} revealed={revealed} />
  }
}

/**
 * A simple card: its category and topic when it has them, then the question,
 * and once `revealed` the answer below a line. With typing practice the learner's
 * own answer comes between them; Enter in its field calls `onReveal`.
 */
function SimpleFaces({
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
  const labels = [
    { term: "Category", value: card.category },
    { term: "Topic", value: card.topic },
  ].filter((label) => label.value)

  return (
    <div className="flex flex-col gap-4 p-6">
      {labels.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {labels.map(({ term, value }) => (
            <div key={term} className="flex min-w-0 gap-2">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="min-w-0 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <Markdown>{card.frontText}</Markdown>
      {card.typingPractice && (
        <TypedAnswer
          sourceId={sourceId}
          card={card}
          revealed={revealed}
          onReveal={onReveal}
        />
      )}
      {revealed && (
        <>
          <Separator />
          <Markdown>{card.backText}</Markdown>
        </>
      )}
    </div>
  )
}
