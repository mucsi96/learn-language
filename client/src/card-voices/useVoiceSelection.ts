import { useState } from "react"
import type { Language } from "@/voices/api"
import type { CardVoice, LanguageVoices, VoiceChoice } from "./api"
import type { useCardSpeech } from "./useCardSpeech"

/** What the learner chose for a language since the dialog was opened, by id. */
type LanguageChoice = {
  chosen?: number
  /** Chosen last, and selected as soon as its audio is made. */
  awaited?: number
}

/**
 * The voices selected to read a card, for each language: those that read it
 * now, until the learner chooses another one with `choose`. A voice that misses
 * audio, which `speech` then makes, is selected once it is there, unless
 * another voice of the language was chosen meanwhile; when making it fails,
 * which is reported, the selection stays as it is. `isWaiting` tells whether any
 * voice is still to be selected, and `choiceOf` what there is to save.
 */
export function useVoiceSelection(speech: ReturnType<typeof useCardSpeech>) {
  const [choices, setChoices] = useState<
    Partial<Record<Language, LanguageChoice>>
  >({})

  function isSelected({ id, isSelected }: CardVoice, language: Language) {
    const chosen = choices[language]?.chosen
    return chosen === undefined ? isSelected : chosen === id
  }

  async function choose(voice: CardVoice, { language, texts }: LanguageVoices) {
    const { id } = voice
    if (isSelected(voice, language) || choices[language]?.awaited === id) return
    if (speech.isReady(voice, texts)) {
      setChoices((choices) => ({ ...choices, [language]: { chosen: id } }))
      return
    }
    setChoices((choices) => ({
      ...choices,
      [language]: { ...choices[language], awaited: id },
    }))
    const isMade = await speech.complete(voice, texts).then(
      () => true,
      () => false
    )
    setChoices((choices) => {
      const choice = choices[language]
      if (choice?.awaited !== id) return choices
      return {
        ...choices,
        [language]: { chosen: isMade ? id : choice.chosen },
      }
    })
  }

  /** The voices chosen in place of those that read the card now, with what they read for it. */
  function choiceOf(languages: LanguageVoices[]): VoiceChoice {
    const changed = languages.flatMap(({ language, texts, voices }) => {
      const chosen = voices.find(({ id }) => id === choices[language]?.chosen)
      const isTheOnlyOneNow = voices.every(
        (voice) => voice.isSelected === (voice === chosen)
      )
      return chosen && !isTheOnlyOneNow ? [{ voice: chosen, texts }] : []
    })
    return {
      voiceIds: changed.map(({ voice }) => voice.id),
      recordings: changed.flatMap(({ voice, texts }) =>
        speech.recordings(voice, texts)
      ),
    }
  }

  return {
    isSelected,
    isWaiting: Object.values(choices).some(
      ({ awaited }) => awaited !== undefined
    ),
    choose,
    choiceOf,
  }
}
