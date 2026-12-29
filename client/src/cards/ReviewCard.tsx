import { useId } from "react"
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { wordTypeHeading } from "@/study/vocabulary"
import {
  useApproveCard,
  useUpdateCard,
  type EditableVocabularyCard,
} from "./api"
import { hasChanges, lastSaved } from "./edit-state"
import { useCardDraft } from "./useCardDraft"
import {
  canBeApproved,
  hasWord,
  vocabularyDraft,
  vocabularyEdit,
} from "./vocabulary-edit"
import { VocabularyFields } from "./VocabularyFields"

/**
 * A card on the Cards In Review page: its German word and word type as last
 * saved, "Mark as reviewed", "Save card" and its fields. The changes, new
 * pictures included, stay here until one of the buttons saves them. Once
 * approved, the card stays, highlighted and marked "Reviewed", and can still be
 * changed and saved.
 */
export function ReviewCard({ card }: { card: EditableVocabularyCard }) {
  const headingId = useId()
  const { state, change, markSaved } = useCardDraft(
    vocabularyDraft(card),
    hasWord
  )
  const update = useUpdateCard(card.sourceId, card.id)
  const approval = useApproveCard(
    card.sourceId,
    card.id,
    "Card marked as reviewed"
  )
  const approved = approval.isSuccess
  const saving = update.isPending || approval.isPending
  const { word, wordType } = lastSaved(state)

  function save() {
    const sent = state.saveable
    update.mutate(vocabularyEdit(sent), { onSuccess: () => markSaved(sent) })
  }

  function approve() {
    const sent = state.saveable
    approval.mutate(vocabularyEdit(sent), { onSuccess: () => markSaved(sent) })
  }

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        "flex min-w-0 flex-col gap-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-6",
        approved && "border-success-soft"
      )}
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
        {approved ? (
          <p className="flex items-center gap-1.5 text-sm font-medium text-success-soft">
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              strokeWidth={2}
              aria-hidden
              className="size-5"
            />
            Reviewed
          </p>
        ) : (
          <Button onClick={approve} disabled={!canBeApproved(state) || saving}>
            Mark as reviewed
          </Button>
        )}
        <Button
          variant="outline"
          onClick={save}
          disabled={!hasChanges(state) || saving}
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
