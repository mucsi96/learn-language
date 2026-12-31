import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"
import type { Language } from "@/voices/api"

/** One of the learner's voices that can read a card. */
export type CardVoice = {
  id: number
  name: string
  /** What identifies its voice model, such as "eleven_v3". */
  model: string
}

/** The voices to choose from in a language the card is read in, never none. */
export type LanguageVoices = { language: Language; voices: CardVoice[] }

const alphabet = new Intl.Collator("de")

/**
 * The voices the card can be read by, for each language in the order it is
 * shown, alphabetically by name; equal names stay in the order the voices were
 * added. They are asked for once each time they come into use, so they stay the
 * same while the learner compares them.
 */
export function useCardVoices(sourceId: string, cardId: string) {
  return useQuery({
    queryKey: ["card-voices", sourceId, cardId],
    queryFn: async () => {
      const query = new URLSearchParams({ sourceId, id: cardId })
      const languages = await fetchApi<LanguageVoices[]>(
        `/api/card/voices?${query}`
      )
      return languages.map(({ language, voices }) => ({
        language,
        voices: voices.toSorted((a, b) => alphabet.compare(a.name, b.name)),
      }))
    },
    gcTime: 0,
    staleTime: Infinity,
    // A failed request counts as stale all the same.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
