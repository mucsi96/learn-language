import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A language voices are chosen for, by its code. */
export type Language = "de" | "hu"

export type Gender = "male" | "female"

/** One of the learner's voices. */
export type Voice = {
  id: number
  language: Language
  name: string
  /** ElevenLabs' own word, such as "premade"; `null` for a voice without one or no longer offered. */
  category: string | null
  /** The name to show for its voice model. */
  model: string
  /** `null` until the learner chooses one; the voice is not used before. */
  gender: Gender | null
  isEnabled: boolean
}

/** Changes one part of the voice `id`, so it cannot overwrite the other with an outdated one. */
type VoiceChange = { id: number } & (
  { gender: Gender } | { isEnabled: boolean }
)

/** Names both the saved voices and the saving of changes. */
const voicesKey = ["voices"]

/** Saves one at a time, so the server too ends up with the last change. */
const savingScope = { id: "voices" }

function withChange(voices: Voice[], change: VoiceChange): Voice[] {
  return voices.map((voice) =>
    voice.id === change.id ? { ...voice, ...change } : voice
  )
}

/**
 * The learner's voices, in the order they were added, as last changed: changes
 * still being saved already show, and one that fails no longer does. `voices`
 * is `undefined` until they are loaded and when loading failed.
 */
export function useVoices() {
  const { data, isPending } = useQuery({
    queryKey: voicesKey,
    queryFn: () => fetchApi<Voice[]>("/api/voices"),
  })
  // In the order the changes were made, so the last one wins.
  const pendingChanges = useMutationState({
    filters: { mutationKey: voicesKey, status: "pending" },
    select: (mutation) => mutation.state.variables as VoiceChange,
  })
  return { voices: data && pendingChanges.reduce(withChange, data), isPending }
}

/** Saves a change of a voice, which `useVoices` shows at once. */
export function useChangeVoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: voicesKey,
    scope: savingScope,
    mutationFn: ({ id, ...change }: VoiceChange) =>
      fetchApi<void>(`/api/voices/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      }),
    onSuccess: async (_, change) => {
      // A read still under way may answer with the voice before this change.
      await queryClient.cancelQueries({ queryKey: voicesKey })
      queryClient.setQueryData<Voice[]>(
        voicesKey,
        (voices) => voices && withChange(voices, change)
      )
    },
  })
}

/**
 * Deletes the voice `id` for good, after which `useVoices` no longer has it.
 * One that is already gone counts as deleted.
 */
export function useDeleteVoice() {
  const queryClient = useQueryClient()
  return useMutation({
    // After the changes still being saved, which may be of this voice.
    scope: savingScope,
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/voices/${id}`, { method: "DELETE" }),
    onSuccess: async (_, id) => {
      // A read still under way may answer with the deleted voice.
      await queryClient.cancelQueries({ queryKey: voicesKey })
      queryClient.setQueryData<Voice[]>(voicesKey, (voices) =>
        voices?.filter((voice) => voice.id !== id)
      )
    },
  })
}
