import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { notice } from "@/lib/notice"
import { languages, makeSpeech, savedVoices, voiceFor } from "@/voices/api"
import {
  saveCardAudio,
  type CardMissingAudio,
  type MissingText,
  type Recording,
} from "./card-audio"

/** How far a card is; a failed one says why. */
type AudioState =
  | { state: "waiting" | "working" | "completed" }
  | { state: "failed"; reason: string }

export type AudioProgress = Pick<CardMissingAudio, "id" | "word"> & AudioState

/** How many texts are read at the same time, whatever card they belong to. */
const textsAtOnce = 3

/**
 * Has the missing audio of cards made, text by text, and saves each card once
 * all its texts are read, so a card that fails stays as it was without stopping
 * the others. `progress` tells how far each of them is, from `start` until
 * `close`. When all are finished, the learner is told how many got their audio
 * and how many failed, and `onDone` is called. Leaving the page gives up the
 * cards not finished yet.
 */
export function useAudioMaking(onDone: () => void) {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState<AudioProgress[] | null>(null)
  const leaving = useRef<AbortController>(null)
  useEffect(() => () => leaving.current?.abort(), [])

  function show(id: string, state: AudioState) {
    setProgress(
      (progress) =>
        progress?.map((card) =>
          card.id === id ? { id, word: card.word, ...state } : card
        ) ?? null
    )
  }

  // A mutation per request: rate-limited ones are retried and those that fail
  // are reported as everywhere in the app.
  const { mutateAsync: readAloud } = useMutation({
    mutationFn: ({
      voiceId,
      text,
      signal,
    }: Omit<Recording, "sound"> & { signal: AbortSignal }) =>
      unlessGivenUp(makeSpeech(voiceId, text, signal), signal),
  })
  const { mutateAsync: save } = useMutation({
    mutationFn: ({
      card,
      recordings,
      signal,
    }: {
      card: CardMissingAudio
      recordings: Recording[]
      signal: AbortSignal
    }) => unlessGivenUp(saveCardAudio(card, recordings, signal), signal),
  })

  async function start(cards: CardMissingAudio[]) {
    const { signal } = (leaving.current = new AbortController())
    setProgress(cards.map(({ id, word }) => ({ id, word, state: "waiting" })))
    const loadingVoices = queryClient.fetchQuery(savedVoices)
    // No text is read before. When it fails, so does every text.
    await loadingVoices.catch(() => {})

    async function record({ text, language }: MissingText): Promise<Recording> {
      const voice = voiceFor(await loadingVoices, language)
      if (!voice) {
        const name = languages.find(({ value }) => value === language)?.label
        throw new Error(`No enabled voice for ${name}`)
      }
      const sound = await readAloud({ voiceId: voice.id, text, signal })
      if (!sound) throw signal.reason
      return { voiceId: voice.id, text, sound }
    }

    /** Waits for the card's recordings and saves them. Whether the card got its audio. */
    async function finish(
      card: CardMissingAudio,
      recordings: Promise<Recording>[]
    ): Promise<boolean> {
      // Also after a failure, the card is in progress until no text is being read.
      await Promise.allSettled(recordings)
      if (signal.aborted) return false
      try {
        await save({ card, recordings: await Promise.all(recordings), signal })
        show(card.id, { state: "completed" })
        return true
      } catch (error) {
        show(card.id, { state: "failed", reason: (error as Error).message })
        return false
      }
    }

    // One list for all, so a card's turn comes once the texts before it are started.
    const waiting = cards
      .map((card) => ({ card, recordings: [] as Promise<Recording>[] }))
      .flatMap(({ card, recordings }) =>
        card.missing.map((text) => ({ card, recordings, text }))
      )
      .values()
    const finishing: Promise<boolean>[] = []
    async function readWaiting() {
      for (const { card, recordings, text } of waiting) {
        if (signal.aborted) return
        show(card.id, { state: "working" })
        const recording = record(text)
        recordings.push(recording)
        // Not waited for here, as saving a card reads nothing.
        if (recordings.length === card.missing.length)
          finishing.push(finish(card, recordings))
        await Promise.allSettled([recording])
      }
    }
    await Promise.all(Array.from({ length: textsAtOnce }, readWaiting))
    const outcomes = await Promise.all(finishing)

    if (!signal.aborted) {
      const completed = outcomes.filter(Boolean).length
      const failed = outcomes.length - completed
      if (completed > 0)
        toast.success(
          `Audio generated successfully for ${countOf(completed)}!`,
          notice
        )
      if (failed > 0)
        toast.error(`Failed to generate audio for ${countOf(failed)}.`, notice)
      onDone()
    }
    // Also when the page was left: cards completed before are ready now.
    const sourceIds = [...new Set(cards.map(({ sourceId }) => sourceId))]
    for (const sourceId of sourceIds)
      queryClient.removeQueries({ queryKey: ["card", sourceId] })
    await Promise.all([
      // The Cards pages show how ready each card is.
      ...sourceIds.map((sourceId) =>
        queryClient.invalidateQueries({ queryKey: ["cards", sourceId] })
      ),
      // The Sources page and the sources' own pages count the ready cards.
      queryClient.invalidateQueries({ queryKey: ["sources"] }),
      // Ready cards may be studied and counted as due.
      queryClient.invalidateQueries({ queryKey: ["study"] }),
    ])
  }

  return { progress, start, close: () => setProgress(null) }
}

/** The answer of `request`, or `undefined` when it was given up with `signal`, which is no failure to report. */
async function unlessGivenUp<T>(
  request: Promise<T>,
  signal: AbortSignal
): Promise<T | undefined> {
  try {
    return await request
  } catch (error) {
    if (signal.aborted) return undefined
    throw error
  }
}

function countOf(cards: number): string {
  return cards === 1 ? "1 card" : `${cards} cards`
}
