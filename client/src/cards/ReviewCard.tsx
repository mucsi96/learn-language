import { useId } from "react"
import { Button } from "@/components/ui/button"
import { wordTypeHeading } from "@/study/vocabulary"
import { useUpdateCard, type EditableVocabularyCard } from "./api"
import { hasChanges, lastSaved } from "./edit-state"
import { useCardDraft } from "./useCardDraft"
import { hasWord, vocabularyDraft, vocabularyEdit } from "./vocabulary-edit"
import { VocabularyFields } from "./VocabularyFields"

/**
 * A card on the Cards In Review page: its German word and word type as last
 * saved, "Save card" and its fields. The changes, new pictures included, stay
 * here until "Save card" saves them.
 */
export function ReviewCard({ card }: { card: EditableVocabularyCard }) {
  const headingId = useId()
  const { state, change, markSaved } = useCardDraft(
    vocabularyDraft(card),
    hasWord
  )
  const update = useUpdateCard(card.sourceId, card.id)
  const { word, wordType } = lastSaved(state)

  function save() {
    const sent = state.saveable
    update.mutate(vocabularyEdit(sent), { onSuccess: () => markSaved(sent) })
  }

  return (
    <article
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-6"
    >
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h2
            id={headingId}
            className="min-w-0 font-heading text-xl font-semibold wrap-break-word text-strong-foreground"
          >
            {word}
          </h2>
          <p className="text-sm text-muted-foreground">
            {wordTypeHeading(wordType)}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={save}
          disabled={!hasChanges(state) || update.isPending}
        >
          Save card
        </Button>
      </header>
      <VocabularyFields
        draft={state.draft}
        onChange={change}
        sectionLevel={3}
      />
    </article>
  )
}
