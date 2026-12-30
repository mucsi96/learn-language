import { useEffect, useRef, useState } from "react"
import { reportFailure } from "@/lib/query-client"
import { type SpeechRecording, startSpeechRecording } from "./speech-recording"

/**
 * Records what the learner says, one recording at a time. `onRecorded` gets each
 * one once it has ended, as it was given to the render in which it was started.
 * `state` is `opening` until the browser has given the microphone; a failure to
 * do so is reported. Leaving ends a recording and discards it.
 */
export function useSpeechRecording(onRecorded: (recording: Blob) => void) {
  const [state, setState] = useState<"idle" | "opening" | "recording">("idle")
  const recordingRef = useRef<SpeechRecording | null>(null)
  const leftRef = useRef(false)

  useEffect(() => {
    leftRef.current = false
    return () => {
      leftRef.current = true
      recordingRef.current?.cancel()
    }
  }, [])

  async function start() {
    setState("opening")
    try {
      const recording = await startSpeechRecording((recorded) => {
        recordingRef.current = null
        setState("idle")
        onRecorded(recorded)
      })
      // The microphone may be allowed only after the learner has left.
      if (leftRef.current) {
        recording.cancel()
        return
      }
      recordingRef.current = recording
      setState("recording")
    } catch (error) {
      setState("idle")
      reportFailure(error as Error)
    }
  }

  return { state, start, stop: () => recordingRef.current?.stop() }
}
