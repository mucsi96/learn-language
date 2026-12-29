import type { EditableVocabularyCard } from "./api"
import { CardHeader } from "./CardHeader"
import { useCardEditor } from "./useCardEditor"
import {
  canBeApproved,
  hasWord,
  vocabularyDraft,
  vocabularyEdit,
} from "./vocabulary-edit"
import { VocabularyFields } from "./VocabularyFields"

/**
 * A vocabulary card's heading row and fields. The changes stay here until
 * "Update", "Remove flag", "Mark as reviewed", offered while the card waits in
 * review, or finished new pictures save them; `kind` is the heading, from the
 * saved card.
 */
export function VocabularyEditor({
  card,
  kind,
}: {
  card: EditableVocabularyCard
  kind: string
}) {
  const { state, draft, change, finishPictures, approve, headerProps } =
    useCardEditor(vocabularyDraft(card), hasWord, vocabularyEdit)

  return (
    <>
      <CardHeader
        {...headerProps}
        kind={kind}
        approval={
          card.readiness === "IN_REVIEW"
            ? {
                available: canBeApproved(state),
                onApprove: approve,
              }
            : undefined
        }
      />
      <VocabularyFields
        draft={draft}
        onChange={change}
        onPicturesFinished={finishPictures}
        sectionLevel={2}
      />
    </>
  )
}
