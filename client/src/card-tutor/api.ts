import { useMutation } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A question of the learner with the AI's answer, `null` as long as there is none. */
export type Exchange = { question: string; answer: string | null }

/** Asks the AI a question about the card as it is stored. Nothing is remembered of it. */
export function useAskAboutCard(sourceId: string, cardId: string) {
  return useMutation({
    mutationFn: (question: string) => {
      const query = new URLSearchParams({ sourceId, id: cardId })
      return fetchApi<{ answer: string }>(`/api/card/explanation?${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      })
    },
  })
}
