import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** Someone who studies with the learner. */
export type LearningPartner = {
  id: number
  name: string
}

const learningPartnersKey = ["learning-partners"]

/** Every learning partner, in the order they were added. */
export function useLearningPartners() {
  return useQuery({
    queryKey: learningPartnersKey,
    queryFn: () => fetchApi<LearningPartner[]>("/api/learning-partners"),
  })
}

/** Adds a learning partner named `name` and refreshes the partners. */
export function useAddLearningPartner() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      fetchApi<LearningPartner>("/api/learning-partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: learningPartnersKey }),
  })
}

/**
 * Deletes a learning partner for good. The partners and the sources, which
 * lose the partner, are refreshed whether or not deleting succeeds.
 */
export function useDeleteLearningPartner() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/learning-partners/${id}`, { method: "DELETE" }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: learningPartnersKey }),
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
      ]),
  })
}
