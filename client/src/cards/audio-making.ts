import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { notice } from "@/lib/notice"
import { isBillingRefusal } from "@/provider-billing/api"
import { useJoinTodaySession } from "@/study/api"
import {
  languages,
  readTexts,
  savedVoices,
  voicesFor,
  type CardText,
  type Language,
  type ReadingProgress,
  type Voice,
} from "@/voices/api"
import {
  saveCardAudio,
  type CardMissingAudio,
  type Recording,
} from "./card-audio"

/** How far a card in progress is: started, a text read last, or all texts read and being saved. */
export type AudioStep =
  { name: "started" } | { name: "read"; text: string } | { name: "saving" }

/** A card in progress. */
type Working = { state: "working"; step: AudioStep } & ReadingProgress

/** How far a card is; a failed one says why. */
type AudioState =
  | { state: "waiting" | "completed" }
  | Working
  | { state: "failed"; reason: string }

export type CardProgress = Pick<CardMissingAudio, "id" | "name"> & AudioState

export type AudioProgress = {
  /** How many cards were to get their audio. */
  total: number
  /** How far each of them is; empty when no audio can be made at all. */
  cards: CardProgress[]
}

/** Why a card failed when one of its texts could not be read, unless it was refused for billing reasons. */
const readingFailed = "Audio generation failed"

/**
 * Has the missing audio of cards made, card by card as fast as the limits allow,
 * and saves each card once all its texts are read, so a card that fails stays as
 * it was without stopping the others. The voices of a language take turns from
 * card to card, starting with the first one each time, and none steps in for
 * another that cannot read. A text with a known speaker is read only by a voice
 * of that gender; a card with a text that no such voice can read fails before
 * anything of it is read.
 * `progress` tells how far each card and its texts are, from `start` until
 * `close`. When all are finished, `onDone` is called and, if any card got its
 * audio, the ready ones join today's session of their source. Then the learner is
 * told how many got their audio and how many failed. Nothing is made, and the
 * learner is told why, when the voices cannot be loaded or a language of the
 * cards has none. Leaving the page gives up the cards not finished yet, and then
 * none joins.
 */
export function useAudioMaking(onDone: () => void) {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState<AudioProgress | null>(null)
  const leaving = useRef<AbortController>(null)
  useEffect(() => () => leaving.current?.abort(), [])

  function change(id: string, next: (card: CardProgress) => AudioState) {
    setProgress(
      (progress) =>
        progress && {
          ...progress,
          cards: progress.cards.map((card) =>
            card.id === id ? { id, name: card.name, ...next(card) } : card
          ),
        }
    )
  }
  const show = (id: string, state: AudioState) => change(id, () => state)
  /** Tells the step that a card in progress has reached. */
  const reach = (id: string, step: AudioStep) =>
    change(id, (card) => (card.state === "working" ? { ...card, step } : card))

  // A mutation per request: rate-limited ones are retried and those that fail
  // are reported as everywhere in the app.
  const { mutateAsync: readAloud } = useMutation({
    mutationFn: ({
      texts,
      ...options
    }: { texts: CardText[] } & Parameters<typeof readTexts>[1]) =>
      unlessGivenUp(readTexts(texts, options), options.signal),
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

  const { mutateAsync: joinTodaySession } = useJoinTodaySession()

  async function start(cards: CardMissingAudio[]) {
    const { signal } = (leaving.current = new AbortController())
    setProgress({
      total: cards.length,
      cards: cards.map(({ id, name }) => ({ id, name, state: "waiting" })),
    })

    function makeNothing(reason: string) {
      setProgress({ total: cards.length, cards: [] })
      toast.error(`Batch audio creation failed: ${reason}`, notice)
    }

    // Asked for anew each time, as they may have changed since the last one.
    const voices = await queryClient.fetchQuery(savedVoices).catch(() => null)
    if (signal.aborted) return
    if (!voices) return makeNothing("Failed to fetch voice configurations")
    const unspoken = languagesWithoutVoice(cards, voices)
    if (unspoken.length > 0)
      return makeNothing(
        `No enabled voice configurations for languages: ${unspoken.join(", ")}`
      )

    // Every card takes its turn, also one that fails before it is read.
    const turns = cards.map((card, turn) => ({
      card,
      turn,
      lack: lackOfVoice(card, voices),
    }))
    for (const { card, lack } of turns)
      if (lack) show(card.id, { state: "failed", reason: lack })

    /**
     * Has the card read and saves it. Whether the card got its audio. `onStarted`
     * is called once none of its texts waits any more.
     */
    const make = async (
      card: CardMissingAudio,
      turn: number,
      onStarted: () => void
    ): Promise<boolean> => {
      const texts = card.missing.map(({ text, language, context, speaker }) => {
        // There is at least one, as checked above.
        const usable = voicesFor(voices, language, speaker)
        return { voiceId: usable[turn % usable.length].id, text, context }
      })
      try {
        const sounds = await readAloud({
          texts,
          signal,
          onProgress: (progress) => {
            change(card.id, (card) => ({
              state: "working",
              step: card.state === "working" ? card.step : { name: "started" },
              ...progress,
            }))
            if (progress.unstarted === 0) onStarted()
          },
          onRead: ({ text }) => reach(card.id, { name: "read", text }),
        }).catch((error: Error) => {
          throw isBillingRefusal(error) ? error : new Error(readingFailed)
        })
        if (!sounds) return false
        reach(card.id, { name: "saving" })
        const recordings = texts.map(({ voiceId, text }, index) => ({
          voiceId,
          text,
          sound: sounds[index],
        }))
        await save({ card, recordings, signal })
        show(card.id, { state: "completed" })
        return true
      } catch (error) {
        show(card.id, { state: "failed", reason: (error as Error).message })
        return false
      } finally {
        // Also when it failed before any text was started.
        onStarted()
      }
    }

    const making: Promise<boolean>[] = []
    for (const { card, turn, lack } of turns) {
      if (lack) continue
      if (signal.aborted) break
      // One card after the other, so that they are read in their order. Texts
      // still being read and saving do not keep the next card waiting.
      await new Promise<void>((onStarted) => {
        making.push(make(card, turn, onStarted))
      })
    }
    const outcomes = await Promise.all(making)
    const completed = outcomes.filter(Boolean).length
    const failed = cards.length - completed
    const sourceIds = [...new Set(cards.map(({ sourceId }) => sourceId))]

    if (!signal.aborted) {
      // Before joining, as the dialog can be closed from now on.
      onDone()
      // All cards of the click: one that failed may have been ready before.
      if (completed > 0)
        await Promise.allSettled(
          sourceIds.map((sourceId) =>
            joinTodaySession({
              sourceId,
              cardIds: cards
                .filter((card) => card.sourceId === sourceId)
                .map(({ id }) => id),
            })
          )
        )
    }
    // The page can have been left while the cards were joining.
    if (!signal.aborted) {
      if (completed > 0)
        toast.success(
          `Audio generated successfully for ${countOf(completed)}!`,
          notice
        )
      if (failed > 0)
        toast.error(`Failed to generate audio for ${countOf(failed)}.`, notice)
    }
    // Also when the page was left: cards completed before are ready now.
    for (const sourceId of sourceIds)
      queryClient.removeQueries({ queryKey: ["card", sourceId] })
    // Forgotten, so the study page never first shows a session without the cards that joined.
    queryClient.removeQueries({ queryKey: ["study"], type: "inactive" })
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

/** The languages of the cards' texts that none of the `voices` may read, in the order they are shown. */
function languagesWithoutVoice(
  cards: CardMissingAudio[],
  voices: Voice[]
): Language[] {
  return languages
    .map(({ value }) => value)
    .filter(
      (language) =>
        cards.some((card) => card.languages.includes(language)) &&
        voicesFor(voices, language).length === 0
    )
}

/** Why the `card` cannot be read when no voice fits the speaker of one of its texts; `undefined` when all can be. */
function lackOfVoice(
  card: CardMissingAudio,
  voices: Voice[]
): string | undefined {
  const text = card.missing.find(
    ({ language, speaker }) => voicesFor(voices, language, speaker).length === 0
  )
  return (
    text &&
    `No enabled ${text.speaker} voice configured for language: ${text.language}`
  )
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
