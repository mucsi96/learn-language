import type { VocabularyStudyCard } from "./api"

/**
 * A vocabulary card's face: the Hungarian meaning and the chosen example's
 * Hungarian sentence on the front; once `revealed`, the German word, its
 * forms and the example's German sentence instead.
 */
export function VocabularyFaces({
  card,
  revealed,
}: {
  card: VocabularyStudyCard
  revealed: boolean
}) {
  const sentence = revealed ? card.example?.german : card.example?.hungarian

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-2xl font-semibold text-card-foreground">
        {revealed ? card.word : card.hungarian}
      </h2>
      {revealed && card.forms.length > 0 && (
        <p className="text-muted-foreground">{card.forms.join(", ")}</p>
      )}
      {sentence && <p>{sentence}</p>}
    </div>
  )
}
