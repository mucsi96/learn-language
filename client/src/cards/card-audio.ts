import { queryOptions, useQuery } from "@tanstack/react-query"
import type { Today } from "@/image-limits/api"
import { fetchApi, fetchFile } from "@/lib/api"
import type { Gender, Language } from "@/voices/api"

/** A text of a card that nobody has read yet. */
export type MissingText = {
  text: string
  language: Language
  /** The sentence that shows how a word is pronounced; `null` for a sentence and without one. */
  context: string | null
  /** Only a voice of this gender may read it; `null` when any voice may. */
  speaker: Gender | null
}

/** A reviewed or ready card that misses audio. */
export type CardMissingAudio = {
  id: string
  sourceId: string
  /** What the learner knows the card by: its German word or sentence, or its identifier without one. */
  name: string
  /** Those of all its texts that need audio, also of texts that have it. */
  languages: Language[]
  /** Never empty. */
  missing: MissingText[]
}

/** What was counted at one moment. */
type MissingAudio = {
  /** Earliest due first. */
  cards: CardMissingAudio[]
  /** Today's audio calls and their limit. */
  today: Today
}

/** A text of a card as the learner's voice `voiceId` has read it. */
export type Recording = {
  voiceId: number
  text: string
  /** A WAV file. */
  sound: ArrayBuffer
}

/**
 * The cards of all sources that miss audio, with today's audio calls. They are
 * asked for each time the page is opened, again once no listed card is left to
 * approve, and again with `countAgain`. `counted` is `undefined` while they are
 * loading and when loading failed, also again.
 */
export function useCardsMissingAudio() {
  const { data, isFetching, isError, refetch } = useQuery({
    // Not below `["cards", …]`, the lists of one source each.
    queryKey: ["cards-missing-audio"],
    queryFn: () => fetchApi<MissingAudio>("/api/cards/missing-audio"),
    staleTime: Infinity,
    gcTime: 0,
  })
  return {
    // The query keeps what it had before, which is outdated by then.
    counted: isFetching || isError ? undefined : data,
    countAgain: () => void refetch(),
  }
}

/**
 * Adds the recordings of all texts a card misses to it and makes the card
 * ready to study, all or nothing.
 */
export function saveCardAudio(
  { sourceId, id }: CardMissingAudio,
  recordings: Recording[],
  signal: AbortSignal
): Promise<void> {
  return fetchApi<void>(
    `/api/card/audio?${new URLSearchParams({ sourceId, id })}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio: recordingsJson(recordings) }),
      signal,
    }
  )
}

/** The recordings as the server takes them. */
export function recordingsJson(recordings: Recording[]) {
  return recordings.map(({ voiceId, text, sound }) => ({
    voiceId,
    text,
    data: toBase64(sound),
  }))
}

/** The sound of a card's audio `id`, a WAV file, which never changes. */
export function cardSound(id: string) {
  return queryOptions({
    queryKey: ["card-audio", id],
    queryFn: async () => {
      const file = await fetchFile(`/api/card-audio/${encodeURIComponent(id)}`)
      if (!file) throw new Error("The audio is empty")
      return file
    },
    staleTime: Infinity,
  })
}

function toBase64(bytes: ArrayBuffer): string {
  return btoa(
    Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join(
      ""
    )
  )
}
