import { useQueryClient, type QueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { fetchFile } from "@/lib/api"
import { playSound } from "@/lib/sound"
import type { CardAudio, SpokenText } from "./api"

/** The side of the card that was read last or still is. */
type Reading = {
  texts: SpokenText[]
  /** Aborted to silence it. */
  controller: AbortController
  /** Whether it was read to its end. */
  finished: boolean
}

/**
 * Reads the shown side of a card aloud by itself, for as long as the component
 * using it is mounted: once for each showing of a card. Turning the card over
 * silences the side being read, except when the side now shown has the same
 * texts or is a silent front: then what is being read goes on. A front is silent
 * without audio and unless `frontAudio` is on; `undefined` stands for not known,
 * and a front still shown when it turns out to be on is read then. Audio that
 * cannot be fetched is reported as every failed query; it is left out, as is
 * audio that cannot be played. `output` gives the page's audio output.
 */
export function useCardReading({
  audio,
  revealed,
  frontAudio,
  output,
}: {
  audio: CardAudio
  revealed: boolean
  frontAudio: boolean | undefined
  output: () => AudioContext
}) {
  const queryClient = useQueryClient()
  const lastRef = useRef<Reading | null>(null)

  useEffect(() => {
    const texts = revealed ? audio.back : audio.front
    const last = lastRef.current
    if (!revealed && (!frontAudio || texts.length === 0)) return
    if (last && haveSameTexts(last.texts, texts)) return
    last?.controller.abort()
    if (texts.length === 0) {
      // A side that was cut off is read again when it is next shown.
      if (!last?.finished) lastRef.current = null
      return
    }
    const reading: Reading = {
      texts,
      controller: new AbortController(),
      finished: false,
    }
    lastRef.current = reading
    const { signal } = reading.controller
    void readAloud(queryClient, output(), texts, signal).then(() => {
      reading.finished = !signal.aborted
    })
  }, [audio, revealed, frontAudio, output, queryClient])

  useEffect(
    () => () => {
      lastRef.current?.controller.abort()
      lastRef.current = null
    },
    []
  )
}

function haveSameTexts(one: SpokenText[], other: SpokenText[]): boolean {
  return (
    one.length === other.length &&
    one.every(({ text }, index) => text === other[index].text)
  )
}

/**
 * Plays the audio of `texts` one after the other until `signal` is aborted. All
 * of it is fetched at the same time, and each text waits for those before it.
 */
async function readAloud(
  queryClient: QueryClient,
  context: AudioContext,
  texts: SpokenText[],
  signal: AbortSignal
): Promise<void> {
  const sounds = texts.map(({ id }) => loadSound(queryClient, context, id))
  for (const loading of sounds) {
    const sound = await loading
    if (signal.aborted) return
    if (sound) await playSound(context, sound, signal)
    if (signal.aborted) return
  }
}

/** The sound of the audio `id`, or `undefined` when it cannot be fetched or played. */
async function loadSound(
  queryClient: QueryClient,
  context: AudioContext,
  id: string
): Promise<AudioBuffer | undefined> {
  try {
    const file = await queryClient.fetchQuery({
      queryKey: ["card-audio", id],
      queryFn: () => fetchSound(id),
      // An audio never changes.
      staleTime: Infinity,
    })
    // Decoding takes the bytes away, so each time it gets its own copy.
    return await context.decodeAudioData(await file.arrayBuffer())
  } catch {
    // Failed fetching is reported already, as every failed query. Audio that
    // cannot be played is no matter for the learner.
    return undefined
  }
}

async function fetchSound(id: string): Promise<Blob> {
  const file = await fetchFile(`/api/card-audio/${encodeURIComponent(id)}`)
  if (!file) throw new Error("The audio is empty")
  return file
}
