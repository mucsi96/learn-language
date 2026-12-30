import { useMutation } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A question of the learner with the AI's answer, `null` as long as there is none. */
export type Exchange = { question: string; answer: string | null }

/**
 * Asks the AI a question about the card as it is stored, after the `earlier`
 * exchanges. Nothing is remembered of it, so each question brings them along.
 */
export function useAskAboutCard(sourceId: string, cardId: string) {
  return useMutation({
    mutationFn: (asked: { question: string; earlier: Exchange[] }) => {
      const query = new URLSearchParams({ sourceId, id: cardId })
      return fetchApi<{ answer: string }>(`/api/card/explanation?${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(asked),
      })
    },
  })
}

/** Turns what the learner said in a recording into text, which is blank when nothing was said. */
export function useTranscribe() {
  return useMutation({
    mutationFn: (recording: Blob) =>
      fetchApi<{ text: string }>("/api/transcription", {
        method: "POST",
        body: recording,
      }),
  })
}
