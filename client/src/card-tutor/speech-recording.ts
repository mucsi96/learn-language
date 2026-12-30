/** Speech being recorded, until one of the two is called or it ends by itself. */
export type SpeechRecording = {
  /** Ends the recording and hands it over. */
  stop: () => void
  /** Ends the recording and discards it. */
  cancel: () => void
}

const maxMs = 15_000

/** A longer silence ends the recording once the learner has spoken. */
const maxPauseMs = 1_200

/** The average level above which sound is speech, as a part of the full volume. */
const speechLevel = 0.02

/** How often the level is measured. The samples span more than this at the usual 44.1 and 48 kHz, so no sound is missed. */
const measureEveryMs = 50
const measuredSamples = 4_096

/** The formats that can be transcribed, the preferred one first. */
const formats = ["audio/webm", "audio/mp4", "audio/ogg"]

/**
 * Records the learner through the device's microphone, once the browser has
 * allowed it, until the learner has spoken and fallen silent, for at most 15
 * seconds. `onRecorded` gets what was recorded, once, whatever ended it but
 * `cancel`. The microphone is released as soon as the recording ends. It fails
 * when the microphone cannot be used.
 */
export async function startSpeechRecording(
  onRecorded: (recording: Blob) => void
): Promise<SpeechRecording> {
  // Created while the learner's click still counts: later, the browser may not
  // let it run.
  const context = new AudioContext()
  const recorder = await startRecorder().catch((cause: unknown) => {
    void context.close()
    throw new Error("The microphone cannot be used", { cause })
  })
  const level = levelMeter(context, recorder.stream)
  const startedAt = performance.now()
  let lastSpokeAt: number | null = null
  const parts: Blob[] = []
  let cancelled = false

  const stop = () => {
    clearInterval(timer)
    recorder.stop()
    release(recorder.stream)
  }
  // Unlike animation frames, a timer also runs while the page is in the background.
  const timer = setInterval(() => {
    const now = performance.now()
    if (level() > speechLevel) lastSpokeAt = now
    const fellSilent = lastSpokeAt !== null && now - lastSpokeAt > maxPauseMs
    if (fellSilent || now - startedAt >= maxMs) stop()
  }, measureEveryMs)
  recorder.addEventListener("dataavailable", ({ data }) => parts.push(data))
  recorder.addEventListener("stop", () => {
    // It also stops by itself, such as when the microphone is unplugged.
    clearInterval(timer)
    release(recorder.stream)
    void context.close()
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

/** Measures the average level of the latest sound, from 0 for silence to 1 for full volume. */
function levelMeter(
  context: AudioContext,
  microphone: MediaStream
): () => number {
  const analyser = new AnalyserNode(context, { fftSize: measuredSamples })
  context.createMediaStreamSource(microphone).connect(analyser)
  const samples = new Float32Array(measuredSamples)
  return () => {
    analyser.getFloatTimeDomainData(samples)
    const squares = samples.reduce((sum, sample) => sum + sample ** 2, 0)
    return Math.sqrt(squares / samples.length)
  }
}

function release(microphone: MediaStream) {
  for (const track of microphone.getTracks()) track.stop()
}
