import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { wordTypeHeading } from "@/study/vocabulary"
import { useCard, type EditableCard } from "./api"
import { grammarForm, sentenceForm, vocabularyForm } from "./card-forms"
import { CardEditor } from "./CardEditor"
import { SimpleEditor } from "./SimpleEditor"
import { vocabularyDraft } from "./vocabulary-edit"

/**
 * A card's own page: a heading naming the card's kind, then its fields. A card
 * that cannot be loaded leaves nothing but the title; the failure is reported
 * as a notification.
 */
export function EditCardPage({
  sourceId,
  cardId,
}: {
  sourceId: string
  cardId: string
}) {
  const { data: card, isPending } = useCard(sourceId, cardId)

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Edit Card")}</title>
      {isPending ? (
        <Spinner aria-label="Loading card" className="size-6 self-center" />
      ) : (
        card &&
        (card.type === "VOCABULARY" ? (
          <CardEditor
            key={card.id}
            card={vocabularyDraft(card)}
            form={vocabularyForm}
            kind={kindName(card)}
          />
        ) : card.type === "SPEECH" ? (
          <CardEditor
            key={card.id}
            card={card}
            form={sentenceForm}
            kind={kindName(card)}
          />
        ) : card.type === "SIMPLE" ? (
          <SimpleEditor key={card.id} card={card} kind={kindName(card)} />
        ) : (
          <CardEditor
            key={card.id}
            card={card}
            form={grammarForm}
            kind={kindName(card)}
          />
        ))
      )}
    </section>
  )
}

/** What the heading calls the card: a vocabulary card's word type, else its kind. */
function kindName(card: EditableCard): string {
  switch (card.type) {
    case "VOCABULARY":
      return wordTypeHeading(card.wordType)
    case "SIMPLE":
      return "Simple"
    case "SPEECH":
      return "Sentence"
    case "GRAMMAR":
      return "Grammar"
  }
}
