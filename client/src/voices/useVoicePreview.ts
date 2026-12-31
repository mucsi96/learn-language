import { useEffect, useRef, useState } from "react"
import { playSound } from "@/lib/sound"

/** The voice being previewed, and whether its audio is still being made or heard. */
export type Preview = { voiceId: number; phase: "making" | "playing" }

/**
 * Has one voice at a time read texts aloud through the page's audio `output`.
 * `start` ends the preview before it, waits for all sound files of `load` and
 * then plays them one after the other; `stop` silences it for good. `preview`
 * is `null` while there is none. When `load` fails, which it reports itself,
 * the preview is over. Leaving the page ends it too.
 */
export function useVoicePreview(output: () => AudioContext) {
  const [preview, setPreview] = useState<Preview | null>(null)
  /** Aborted when the latest preview is over before its time. */
  const latestRef = useRef<AbortController | null>(null)

  useEffect(() => () => latestRef.current?.abort(), [])

  async function start(voiceId: number, load: () => Promise<ArrayBuffer[]>) {
    latestRef.current?.abort()
    const latest = new AbortController()
    latestRef.current = latest
    const { signal } = latest
    // Within the click, so that phones let the sounds be heard later.
    const context = output()

    setPreview({ voiceId, phase: "making" })
    try {
      const files = await load()
      const sounds = await Promise.all(
        // Decoding takes the bytes away, so it gets a copy.
        files.map((file) => context.decodeAudioData(file.slice(0)))
      )
      if (signal.aborted) return
      setPreview({ voiceId, phase: "playing" })
      for (const sound of sounds) {
        await playSound(context, sound, signal)
        if (signal.aborted) return
      }
    } catch {
      // Reported already. Audio that cannot be played is left unheard.
    }
    if (!signal.aborted) setPreview(null)
  }

  function stop() {
    latestRef.current?.abort()
    setPreview(null)
  }

  return { preview, start, stop }
}
