import { Markdown } from "@/components/markdown"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { SimpleStudyCard, StudyCard } from "./api"
import { GrammarFaces } from "./GrammarFaces"
import { SentenceFaces } from "./SentenceFaces"
import { VocabularyFaces } from "./VocabularyFaces"

/**
 * The flashcard's height, the same for every card so the card keeps its size
 * from one card to the next; longer content scrolls inside it.
 */
export const flashcardHeight = "h-[28rem]"

/**
 * The card being studied, its faces by its type: the question side, and once
 * `revealed` the answer side. Clicking it asks to reveal or hide the answer.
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
  return (
    <section
      aria-label="Flashcard"
      onClick={onToggle}
      className={cn(
        flashcardHeight,
        "relative col-span-full flex cursor-pointer flex-col gap-4 overflow-y-auto rounded-xl border bg-card p-6 text-card-foreground shadow-sm"
      )}
    >
      <Faces card={card} revealed={revealed} />
    </section>
  )
}

function Faces({ card, revealed }: { card: StudyCard; revealed: boolean }) {
  switch (card.type) {
    case "SIMPLE":
      return <SimpleFaces card={card} revealed={revealed} />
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
 * and once `revealed` the answer below a line.
 */
function SimpleFaces({
  card,
  revealed,
}: {
  card: SimpleStudyCard
  revealed: boolean
}) {
  const labels = [
    { term: "Category", value: card.category },
    { term: "Topic", value: card.topic },
  ].filter((label) => label.value)

  return (
    <>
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
    </>
  )
}
