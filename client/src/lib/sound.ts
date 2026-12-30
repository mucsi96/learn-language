import { useCallback, useEffect, useRef } from "react"

/**
 * The page's one way to the speakers: a function that returns it ready to play,
 * opened when it is first called and closed when the page is left. Phones let a
 * page play sounds only after it was called within a click.
 */
export function useAudioOutput(): () => AudioContext {
  const contextRef = useRef<AudioContext | null>(null)

  useEffect(
    () => () => {
      void contextRef.current?.close()
      contextRef.current = null
    },
    []
  )

  return useCallback(() => {
    const context = (contextRef.current ??= new AudioContext())
    void context.resume()
    return context
  }, [])
}

/** Plays `sound` until it ends or `signal` is aborted, which silences it at once. */
export function playSound(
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
