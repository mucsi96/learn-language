import type { SpeechStudyCard } from "./api"

/**
 * A sentence card's face: the chosen sentence's Hungarian translation on the
 * front, and once `revealed` its German sentence instead, as plain text. A
 * face without its sentence shows none.
 */
export function SentenceFaces({
  card,
  revealed,
}: {
  card: SpeechStudyCard
  revealed: boolean
}) {
  const sentence = revealed ? card.example?.german : card.example?.hungarian

  return sentence ? <p className="text-2xl font-medium">{sentence}</p> : null
}
