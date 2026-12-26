import { cn } from "@/lib/utils"
import type { VocabularyStudyCard } from "./api"
import { ExamplePictures } from "@/components/example-pictures"
import {
  genderColors,
  genderNames,
  wordTypeColors,
  wordTypeNames,
} from "./vocabulary"

/**
 * A vocabulary card's face: its word type label on both faces, then the
 * Hungarian meaning and the chosen example's Hungarian sentence on the front;
 * once `revealed`, the German word in its gender's colour, its forms and the
 * example's German sentence instead. The example's favourite pictures follow
 * on both faces.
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
    <div className="flex flex-col gap-3 p-6">
      {card.wordType && (
        <dl>
          <dt className="sr-only">Word type</dt>
          <dd
            className={cn(
              "inline-flex rounded-md border border-current px-2 py-0.5 text-sm font-medium",
              wordTypeColors[card.wordType]
            )}
          >
            {wordTypeNames[card.wordType]}
          </dd>
        </dl>
      )}
      {revealed ? (
        <div>
          <h2
            className={cn(
              "text-2xl font-semibold",
              card.gender ? genderColors[card.gender] : "text-card-foreground"
            )}
          >
            {card.word}
          </h2>
          {card.gender && (
            <span className="sr-only">Gender: {genderNames[card.gender]}</span>
          )}
        </div>
      ) : (
        <h2 className="text-2xl font-semibold text-card-foreground">
          {card.hungarian}
        </h2>
      )}
      {revealed && card.forms.length > 0 && (
        <p className="text-muted-foreground">{card.forms.join(", ")}</p>
      )}
      {sentence && <p>{sentence}</p>}
      {card.example && (
        <ExamplePictures
          pictureIds={card.example.pictureIds}
          // Without a Hungarian sentence the front names its pictures by the
          // meaning, so they never give away the German sentence.
          name={sentence ?? card.hungarian ?? ""}
        />
      )}
    </div>
  )
}
