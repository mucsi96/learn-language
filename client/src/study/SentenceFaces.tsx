import type { SpeechStudyCard } from "./api"
import { ExamplePictures } from "@/components/example-pictures"

/**
 * A sentence card's face: the chosen sentence's favourite pictures, then its
 * Hungarian translation on the front, and once `revealed` its German sentence
 * instead, as plain text. A face without its sentence shows none.
 */
export function SentenceFaces({
  card,
  revealed,
}: {
  card: SpeechStudyCard
  revealed: boolean
}) {
  const sentence = revealed ? card.example?.german : card.example?.hungarian

  return (
    <div className="flex flex-col gap-3 p-6">
      {card.example && (
        <ExamplePictures
          pictureIds={card.example.pictureIds}
          // Pictures are named by the sentence the face shows; a front
          // without one leaves them unnamed so the German sentence stays hidden.
          name={sentence ?? ""}
        />
      )}
      {sentence && <p className="text-2xl font-medium">{sentence}</p>}
    </div>
  )
}
