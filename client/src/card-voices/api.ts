import { useQuery } from "@tanstack/react-query"
import { type Recording, recordingsJson } from "@/cards/card-audio"
import { fetchApi } from "@/lib/api"
import { germanOrder } from "@/lib/sorting"
import type { Language } from "@/voices/api"
import type { SpokenText } from "@/voices/useMadeSpeech"

/** One of the learner's voices that can read a card. */
export type CardVoice = {
  id: number
  name: string
  /** What identifies its voice model, such as "eleven_v3". */
  model: string
  /** Whether it reads any of the card's texts now. */
  isSelected: boolean
  /** What it has read of the card's texts in its language, at most one audio for each. */
  audio: { id: string; text: string }[]
}

/** A language the card is read in. */
export type LanguageVoices = {
  language: Language
  /** What is read of the card, in this order, never nothing. */
  texts: SpokenText[]
  /** The voices to choose from, never none. */
  voices: CardVoice[]
}

/** The voices a card is to be read by from now on. */
export type VoiceChoice = {
  /** At most one for each language; a language without one stays as it is. */
  voiceIds: number[]
  /** What was made of the card's texts by these voices. */
  recordings: Recording[]
}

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
      const languages = await fetchApi<LanguageVoices[]>(
        cardVoicesPath(sourceId, cardId)
      )
      return languages.map((language) => ({
        ...language,
        voices: language.voices.toSorted((a, b) =>
          germanOrder.compare(a.name, b.name)
        ),
      }))
    },
    gcTime: 0,
    staleTime: Infinity,
    // A failed request counts as stale all the same.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

/** Has the card read by the chosen voices, all or nothing. */
export function saveCardVoices(
  sourceId: string,
  cardId: string,
  { voiceIds, recordings }: VoiceChoice
): Promise<void> {
  return fetchApi<void>(cardVoicesPath(sourceId, cardId), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ voiceIds, audio: recordingsJson(recordings) }),
  })
}

function cardVoicesPath(sourceId: string, cardId: string): string {
  return `/api/card/voices?${new URLSearchParams({ sourceId, id: cardId })}`
}
