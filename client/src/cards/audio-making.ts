import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { notice } from "@/lib/notice"
import { isBillingRefusal } from "@/provider-billing/api"
import { useJoinTodaySession } from "@/study/api"
import {
  languages,
  makeSpeech,
  savedVoices,
  voicesFor,
  type Language,
  type Voice,
} from "@/voices/api"
import {
  saveCardAudio,
  type CardMissingAudio,
  type MissingText,
  type Recording,
} from "./card-audio"

/** How far a card in progress is: started, a text read last, or all texts read and being saved. */
export type AudioStep =
  { name: "started" } | { name: "read"; text: string } | { name: "saving" }

/** A card in progress, with how many of its texts are being read and how many are not started yet. */
type Working = {
  state: "working"
  step: AudioStep
  reading: number
  unstarted: number
}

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

/** How many texts are read at the same time, whatever card they belong to. */
const textsAtOnce = 3

/** Why a card failed when one of its texts could not be read, unless it was refused for billing reasons. */
const readingFailed = "Audio generation failed"

/**
 * Has the missing audio of cards made, text by text, and saves each card once
 * all its texts are read, so a card that fails stays as it was without stopping
 * the others. Once a text cannot be read, no further ones of its card are. The
 * voices of a language take turns from card to card, starting with the first
 * one each time, and none steps in for another that cannot read. A text with a
 * known speaker is read only by a voice of that gender; a card with a text that
 * no such voice can read fails before anything of it is read.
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
  /** Changes what is told about a card in progress. */
  const advance = (id: string, next: (card: Working) => Partial<Working>) =>
    change(id, (card) =>
      card.state === "working" ? { ...card, ...next(card) } : card
    )

  // A mutation per request: rate-limited ones are retried and those that fail
  // are reported as everywhere in the app.
  const { mutateAsync: readAloud } = useMutation({
    mutationFn: ({
      voiceId,
      text,
      context,
      signal,
    }: Omit<Recording, "sound"> &
      Pick<MissingText, "context"> & { signal: AbortSignal }) =>
      unlessGivenUp(makeSpeech(voiceId, text, { context, signal }), signal),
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

    /** The cards with a text that could not be read, and why they fail. */
    const unreadable = new Map<CardMissingAudio, string>()

    const record = async (
      card: CardMissingAudio,
      turn: number,
      { text, language, context, speaker }: MissingText
    ): Promise<Recording> => {
      advance(card.id, ({ unstarted }) => ({ unstarted: unstarted - 1 }))
      // Reading is paid for, and this card fails anyway.
      if (unreadable.has(card)) throw new Error(readingFailed)
      // There is at least one, as checked above.
      const usable = voicesFor(voices, language, speaker)
      const { id: voiceId } = usable[turn % usable.length]
      advance(card.id, ({ reading }) => ({ reading: reading + 1 }))
      const sound = await readAloud({ voiceId, text, context, signal }).catch(
        (error: Error) => {
          // Billing trouble is told, whatever else happened to the card's other texts.
          if (isBillingRefusal(error)) unreadable.set(card, error.message)
          else if (!unreadable.has(card)) unreadable.set(card, readingFailed)
          advance(card.id, ({ reading }) => ({ reading: reading - 1 }))
          throw error
        }
      )
      if (!sound) throw signal.reason
      advance(card.id, ({ reading }) => ({
        step: { name: "read", text },
        reading: reading - 1,
      }))
      return { voiceId, text, sound }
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
        const made = await Promise.all(recordings)
        advance(card.id, () => ({ step: { name: "saving" } }))
        await save({ card, recordings: made, signal })
        show(card.id, { state: "completed" })
        return true
      } catch (error) {
        const reason = unreadable.get(card) ?? (error as Error).message
        show(card.id, { state: "failed", reason })
        return false
      }
    }

    // One list for all, so a card's turn comes once the texts before it are started.
    const waiting = turns
      .filter(({ lack }) => !lack)
      .map(({ card, turn }) => ({
        card,
        turn,
        recordings: [] as Promise<Recording>[],
      }))
      .flatMap(({ card, turn, recordings }) =>
        card.missing.map((text) => ({ card, turn, recordings, text }))
      )
      .values()
    const finishing: Promise<boolean>[] = []
    async function readWaiting() {
      for (const { card, turn, recordings, text } of waiting) {
        if (signal.aborted) return
        if (recordings.length === 0)
          show(card.id, {
            state: "working",
            step: { name: "started" },
            reading: 0,
            unstarted: card.missing.length,
          })
        const recording = record(card, turn, text)
        recordings.push(recording)
        // Not waited for here, as saving a card reads nothing.
        if (recordings.length === card.missing.length)
          finishing.push(finish(card, recordings))
        await Promise.allSettled([recording])
      }
    }
    await Promise.all(Array.from({ length: textsAtOnce }, readWaiting))
    const outcomes = await Promise.all(finishing)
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
