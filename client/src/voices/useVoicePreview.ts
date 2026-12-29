import { useMutation } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { isBillingRefusal } from "@/provider-billing/api"
import { makeSpeech } from "./api"

/** The voice being previewed, and whether its audio is still being made or heard. */
type Preview = { voiceId: number; phase: "making" | "playing" }

/**
 * What the voices have read or are reading, by voice and text. That is enough
 * to tell sounds apart: a voice never changes its language or model.
 */
type MadeSounds = Map<string, Promise<AudioBuffer>>

/** What `useVoicePreview` gives to the page. */
export type VoicePreviewer = ReturnType<typeof useVoicePreview>

/**
 * Has one voice at a time read texts aloud. `start` ends the preview before
 * it, makes the audio of all `texts` and then plays them one after the other;
 * `stop` silences it for good. `preview` is `null` while there is none. A text
 * a voice has read already is not asked for again. A failure is reported as of
 * every request, and leaving the page ends and forgets it all.
 */
export function useVoicePreview() {
  const [preview, setPreview] = useState<Preview | null>(null)
  // One request for all texts, so that a failure is reported once.
  const { mutateAsync: makeSounds } = useMutation({ mutationFn: soundsOf })
  const contextRef = useRef<AudioContext | null>(null)
  const madeRef = useRef<MadeSounds>(new Map())
  /** Aborted when the latest preview is over before its time. */
  const latestRef = useRef<AbortController | null>(null)

  useEffect(
    () => () => {
      latestRef.current?.abort()
      void contextRef.current?.close()
      contextRef.current = null
    },
    []
  )

  async function start(voiceId: number, texts: string[]) {
    latestRef.current?.abort()
    const latest = new AbortController()
    latestRef.current = latest
    const { signal } = latest
    const context = (contextRef.current ??= new AudioContext())
    // Within the click: phones let a page play sounds later only after that.
    void context.resume()

    setPreview({ voiceId, phase: "making" })
    try {
      const sounds = await makeSounds({
        context,
        made: madeRef.current,
        voiceId,
        texts,
      })
      if (signal.aborted) return
      setPreview({ voiceId, phase: "playing" })
      for (const sound of sounds) {
        await play(context, sound, signal)
        if (signal.aborted) return
      }
    } catch {
      // Reported already, as every failed mutation.
    }
    if (!signal.aborted) setPreview(null)
  }

  function stop() {
    latestRef.current?.abort()
    setPreview(null)
  }

  return { preview, start, stop }
}

/**
 * Has the voice read all `texts` at the same time, but for those in `made`. It
 * fails once all are settled, with a billing refusal before any other failure.
 */
async function soundsOf({
  context,
  made,
  voiceId,
  texts,
}: {
  context: AudioContext
  made: MadeSounds
  voiceId: number
  texts: string[]
}): Promise<AudioBuffer[]> {
  const sounds = texts.map((text) => {
    const key = `${voiceId}: ${text}`
    const known = made.get(key)
    if (known) return known
    const sound = makeSpeech(voiceId, text).then((file) =>
      context.decodeAudioData(file)
    )
    made.set(key, sound)
    // A failed one is asked for again the next time.
    sound.catch(() => made.delete(key))
    return sound
  })
  const billingRefusal = (await Promise.allSettled(sounds)).find(
    (outcome) =>
      outcome.status === "rejected" && isBillingRefusal(outcome.reason)
  )
  if (billingRefusal?.status === "rejected") throw billingRefusal.reason
  return Promise.all(sounds)
}

/** Plays `sound` until it ends or `signal` is aborted, which silences it at once. */
function play(
  context: AudioContext,
  sound: AudioBuffer,
  signal: AbortSignal
): Promise<void> {
  return new Promise((resolve) => {
    const source = context.createBufferSource()
    source.buffer = sound
    source.connect(context.destination)
    source.addEventListener("ended", () => resolve())
    signal.addEventListener("abort", () => source.stop())
    source.start()
  })
}
