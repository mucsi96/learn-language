import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A language voices are chosen for, by its code. */
export type Language = "de" | "hu"

/** One of the learner's voices. */
export type Voice = {
  id: number
  language: Language
  name: string
  /** ElevenLabs' own word, such as "premade"; `null` for a voice without one or no longer offered. */
  category: string | null
  /** The name to show for its voice model. */
  model: string
}

/** The learner's voices, in the order they were added. */
export function useVoices() {
  return useQuery({
    queryKey: ["voices"],
    queryFn: () => fetchApi<Voice[]>("/api/voices"),
  })
}
