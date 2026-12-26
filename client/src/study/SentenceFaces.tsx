import type { SpeechStudyCard } from "./api"
import { PicturedFace } from "./PicturedFace"

/**
 * A sentence card's face: the chosen sentence's favourite pictures with its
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
    <PicturedFace
      pictureIds={card.example?.pictureIds ?? []}
      // Pictures are named by the sentence the face shows; a front without
      // one leaves them unnamed so the German sentence stays hidden.
      name={sentence ?? ""}
    >
      {sentence && <p className="text-2xl font-medium">{sentence}</p>}
    </PicturedFace>
  )
}
