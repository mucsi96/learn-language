import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A point of grammar that grammar cards practise, such as "Akkusativ". */
export type GrammarTopic = {
  id: number
  name: string
}

const grammarTopicsKey = ["grammar-topics"]

/** Every grammar topic, in alphabetical order of the names. */
export function useGrammarTopics() {
  return useQuery({
    queryKey: grammarTopicsKey,
    queryFn: () => fetchApi<GrammarTopic[]>("/api/grammar-topics"),
  })
}

/** Adds a grammar topic named `name`; pending until the topics are refreshed. */
export function useAddGrammarTopic() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      fetchApi<GrammarTopic>("/api/grammar-topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: grammarTopicsKey }),
  })
}

/**
 * Gives a grammar topic another name; pending until the topics are refreshed,
 * whether or not renaming succeeds.
 */
export function useRenameGrammarTopic() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: GrammarTopic) =>
      fetchApi<GrammarTopic>(`/api/grammar-topics/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: grammarTopicsKey }),
  })
}

/**
 * Deletes a grammar topic for good. The topics are refreshed whether or not
 * deleting succeeds.
 */
export function useDeleteGrammarTopic() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/grammar-topics/${id}`, { method: "DELETE" }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: grammarTopicsKey }),
  })
}
