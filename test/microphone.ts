// The microphone, a device the tests stand in for: the browser gives the app a
// real stream with arranged sounds, and what the app does with it is noted.
import { expect, type Page } from "@playwright/test";

/** A stretch of what the microphone hears: a tone of this average level, from 0 for silence to 1 for full volume. */
export type Sound = { seconds: number; level: number };

/** What the browser and the device allow. By default they give a microphone and record in every format the browser knows. */
type Limits = {
  /** The error the browser gives instead of a microphone: it is not allowed, or there is none. */
  refusal?: "NotAllowedError" | "NotFoundError";
  /** The only format that can be recorded, such as `audio/wav`. Of `audio/ogg` only its first bytes are given. */
  onlyFormat?: string;
};

/** What the app did with a microphone it was given. Times are in seconds since then, `null` until it happens. */
export type MicrophoneUse = { recordedUntil: number | null; releasedAt: number | null; inUse: boolean };

/** What the page notes: every microphone given to the app, and how long it has been heard. */
type Notes = { uses: MicrophoneUse[]; secondsHeard: () => number };
type NotingWindow = Window & { microphoneNotes: Notes };

/**
 * Makes every microphone the app gets from now on hear `sounds` one after the
 * other, and then silence. It has to be called before the page is opened.
 */
export async function arrangeMicrophone(page: Page, sounds: Sound[], limits: Limits = {}): Promise<void> {
  await page.addInitScript(standInForMicrophone, { sounds, limits });
}

/** Every microphone the app was given since the page was loaded, in this order. */
export function microphoneUses(page: Page): Promise<MicrophoneUse[]> {
  return page.evaluate(() => (window as unknown as NotingWindow).microphoneNotes.uses);
}

/** For how many seconds the microphone given last has been heard, whether or not the app still listens. */
export function secondsHeard(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as NotingWindow).microphoneNotes.secondsHeard());
}

/** Waits until the microphone given last has been heard for `seconds`. */
export async function hearFor(page: Page, seconds: number): Promise<void> {
  await expect.poll(() => secondsHeard(page), { timeout: (seconds + 5) * 1000 }).toBeGreaterThanOrEqual(seconds);
}

/** Runs in the page: replaces what the browser gives to the app, and nothing of the app. */
function standInForMicrophone({ sounds, limits }: { sounds: Sound[]; limits: Limits }) {
  const notes: Notes = { uses: [], secondsHeard: () => 0 };
  (window as unknown as NotingWindow).microphoneNotes = notes;
  const useOf = new WeakMap<MediaStream, { use: MicrophoneUse; now: () => number }>();

  navigator.mediaDevices.getUserMedia = async () => {
    if (limits.refusal) throw new DOMException("Refused by the test", limits.refusal);
    const context = new AudioContext();
    await context.resume();
    const microphone = context.createMediaStreamDestination();
    const volume = new GainNode(context, { gain: 0 });
    const tone = new OscillatorNode(context, { frequency: 440 });
    tone.connect(volume).connect(microphone);
    const start = context.currentTime;
    const end = sounds.reduce((time, { seconds, level }) => {
      // The average level of a tone is its peak divided by the root of two.
      volume.gain.setValueAtTime(level * Math.SQRT2, time);
      return time + seconds;
    }, start);
    volume.gain.setValueAtTime(0, end);
    tone.start();

    const now = () => context.currentTime - start;
    const use: MicrophoneUse = { recordedUntil: null, releasedAt: null, inUse: true };
    const [track] = microphone.stream.getTracks();
    const stop = track.stop.bind(track);
    track.stop = () => {
      stop();
      use.releasedAt ??= now();
      use.inUse = track.readyState !== "ended";
    };
    useOf.set(microphone.stream, { use, now });
    notes.uses.push(use);
    notes.secondsHeard = now;
    return microphone.stream;
  };

  const { onlyFormat } = limits;
  if (onlyFormat === "audio/ogg") {
    // The tests' browser cannot record Ogg.
    window.MediaRecorder = class extends EventTarget {
      state: RecordingState = "inactive";
      readonly mimeType = "audio/ogg";
      constructor(readonly stream: MediaStream) {
        super();
      }
      start() {
        this.state = "recording";
      }
      stop() {
        if (this.state === "inactive") return;
        this.state = "inactive";
        // As in a browser, the events come only after the call.
        setTimeout(() => {
          this.dispatchEvent(new BlobEvent("dataavailable", { data: new Blob(["OggS"]) }));
          this.dispatchEvent(new Event("stop"));
        });
      }
    } as unknown as typeof MediaRecorder;
  }

  const { start } = MediaRecorder.prototype;
  MediaRecorder.prototype.start = function (...slice) {
    const recorded = useOf.get(this.stream);
    this.addEventListener("stop", () => {
      if (recorded) recorded.use.recordedUntil = recorded.now();
    });
    start.apply(this, slice);
  };

  if (onlyFormat) MediaRecorder.isTypeSupported = (type) => type.split(";")[0] === onlyFormat;
}
