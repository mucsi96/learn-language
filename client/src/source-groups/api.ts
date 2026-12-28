import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A named group of related sources. */
export type SourceGroup = {
  id: string
  name: string
}

const sourceGroupsKey = ["source-groups"]

/** Orders names alphabetically whatever their case, with "Ü" next to "U". */
const germanOrder = new Intl.Collator("de")

/** The groups in alphabetical order of the names. */
export function byName(groups: SourceGroup[]): SourceGroup[] {
  return groups.toSorted((a, b) => germanOrder.compare(a.name, b.name))
}

/** Every source group, in alphabetical order of the names. */
export function useSourceGroups() {
  return useQuery({
    queryKey: sourceGroupsKey,
    queryFn: () => fetchApi<SourceGroup[]>("/api/source-groups"),
    select: byName,
  })
}

/** Adds a source group named `name`; pending until the groups are refreshed. */
export function useAddSourceGroup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      fetchApi<SourceGroup>("/api/source-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: sourceGroupsKey }),
  })
}

/**
 * Deletes a source group for good. The groups are refreshed whether or not
 * deleting succeeds.
 */
export function useDeleteSourceGroup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>(`/api/source-groups/${id}`, { method: "DELETE" }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: sourceGroupsKey }),
  })
}
