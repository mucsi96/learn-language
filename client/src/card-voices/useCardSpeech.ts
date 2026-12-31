import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { cardSound } from "@/cards/card-audio"
import { useMadeSpeech, type SpokenText } from "@/voices/useMadeSpeech"
import type { CardVoice } from "./api"

/**
 * A card's `texts` as its voices read them: the audio the card has, and what is
 * made for a voice that misses some, which is kept only as long as the
 * component using it is mounted. `isReady` tells whether nothing has to be made
 * for a voice, `isMaking` whether something is being made, and `load` returns
 * the sound files of all `texts`, in their order, making what is missing. Its
 * failures are reported.
 */
export function useCardSpeech() {
  const queryClient = useQueryClient()
  const { make, making } = useMadeSpeech()
  /** What was made for the voices, by their id: a file for each text they missed. */
  const [made, setMade] = useState<ReadonlyMap<number, ArrayBuffer[]>>(
    new Map()
  )

  async function makeMissing(
    { id }: CardVoice,
    missing: SpokenText[]
  ): Promise<ArrayBuffer[]> {
    if (missing.length === 0) return []
    const known = made.get(id)
    if (known) return known
    const files = await make(id, missing)
    setMade((made) => new Map(made).set(id, files))
    return files
  }

  async function load(
    voice: CardVoice,
    texts: SpokenText[]
  ): Promise<ArrayBuffer[]> {
    const missing = missingTexts(voice, texts)
    const [stored, files] = await Promise.all([
      Promise.all(
        voice.audio.map(async ({ id, text }) => {
          const file = await queryClient.fetchQuery(cardSound(id))
          return [text, await file.arrayBuffer()] as const
        })
      ),
      makeMissing(voice, missing),
    ])
    const byText = new Map([
      ...stored,
      ...missing.map(({ text }, index) => [text, files[index]] as const),
    ])
    return texts.map(({ text }) => byText.get(text)!)
  }

  return {
    isReady: (voice: CardVoice, texts: SpokenText[]) =>
      made.has(voice.id) || missingTexts(voice, texts).length === 0,
    isMaking: ({ id }: CardVoice) => making.includes(id),
    load,
  }
}

/** Those of the `texts` that the card has no audio of by the voice. */
function missingTexts({ audio }: CardVoice, texts: SpokenText[]): SpokenText[] {
  return texts.filter(({ text }) => !audio.some((own) => own.text === text))
}
