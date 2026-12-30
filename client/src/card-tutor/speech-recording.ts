/** Speech being recorded, until one of the two is called or its time is over. */
export type SpeechRecording = {
  /** Ends the recording and hands it over. */
  stop: () => void
  /** Ends the recording and discards it. */
  cancel: () => void
}

const maxMs = 15_000

/** The formats that can be transcribed, the preferred one first. */
const formats = ["audio/webm", "audio/mp4", "audio/ogg"]

/**
 * Records the learner through the device's microphone, once the browser has
 * allowed it, for at most 15 seconds. `onRecorded` gets what was recorded, once,
 * whatever ended it but `cancel`. The microphone is released as soon as the
 * recording ends. It fails when the microphone cannot be used.
 */
export async function startSpeechRecording(
  onRecorded: (recording: Blob) => void
): Promise<SpeechRecording> {
  const recorder = await startRecorder().catch((cause: unknown) => {
    throw new Error("The microphone cannot be used", { cause })
  })
  const parts: Blob[] = []
  let cancelled = false

  const stop = () => {
    clearTimeout(timer)
    recorder.stop()
    release(recorder.stream)
  }
  const timer = setTimeout(stop, maxMs)
  recorder.addEventListener("dataavailable", ({ data }) => parts.push(data))
  recorder.addEventListener("stop", () => {
    // It also stops by itself, such as when the microphone is unplugged.
    clearTimeout(timer)
    release(recorder.stream)
    if (!cancelled) onRecorded(new Blob(parts, { type: recorder.mimeType }))
  })

  return {
    stop,
    cancel: () => {
      cancelled = true
      stop()
    },
  }
}

/** Opens the microphone and begins to record it. */
async function startRecorder(): Promise<MediaRecorder> {
  const mimeType = formats.find((format) =>
    MediaRecorder.isTypeSupported(format)
  )
  if (!mimeType) throw new Error("No format to record in")
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  try {
    const recorder = new MediaRecorder(stream, { mimeType })
    recorder.start()
    return recorder
  } catch (error) {
    release(stream)
    throw error
  }
}

function release(microphone: MediaStream) {
  for (const track of microphone.getTracks()) track.stop()
}
