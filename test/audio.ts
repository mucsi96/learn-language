// Sounds to store, and what the browser plays: recorded where the app hands its
// sounds to the browser's Web Audio, so nothing of the app is stood in for.
import type { Page } from "@playwright/test";

const sampleRate = 24_000;

/** A tone of this many seconds as the app stores audio: a WAV file with one channel of 16-bit samples. */
export function wav(seconds: number): Buffer {
  const samples = Int16Array.from({ length: Math.round(seconds * sampleRate) }, (_, index) =>
    Math.round(8_000 * Math.sin((2 * Math.PI * 440 * index) / sampleRate)),
  );
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + samples.byteLength, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16); // The length of the format, up to "data".
  header.writeUInt16LE(1, 20); // Uncompressed.
  header.writeUInt16LE(1, 22); // One channel.
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // Bytes per second.
  header.writeUInt16LE(2, 32); // Bytes per sample.
  header.writeUInt16LE(16, 34); // Bits per sample.
  header.write("data", 36);
  header.writeUInt32LE(samples.byteLength, 40);
  return Buffer.concat([header, Buffer.from(samples.buffer)]);
}

/** How many seconds of sound the browser finds in a stored `sound`. It fails when the browser cannot play it. */
export function playableSeconds(page: Page, sound: Buffer): Promise<number> {
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
    const { duration } = await new OfflineAudioContext(1, 1, 24_000).decodeAudioData(bytes.buffer);
    return duration;
  }, sound.toString("base64"));
}

/** A text the browser has begun to play, read by the learner's voice with the id `voiceId`. */
export type Reading = {
  voiceId: number;
  text: string;
  /** How long it is, to a tenth of a second. */
  seconds: number;
  /** `ended` when it was played to its end, `stopped` when it was silenced before. */
  state: "playing" | "ended" | "stopped";
};

/** What the page reports about a sound: that it begins, with the bytes it was decoded from, or how it is over. */
type SoundEvent =
  | { id: string; state: "playing"; bytes: string; seconds: number }
  | { id: string; state: "ended" | "stopped" };

/**
 * Records what the page plays from now on, also after a reload. It has to be
 * called before the page is opened. `heard` returns the texts in the order they
 * began, each with how it stands.
 */
export async function listen(page: Page): Promise<{ heard: () => Reading[] }> {
  /** What the app was given to play, by its bytes. */
  const speeches = new Map<string, Pick<Reading, "voiceId" | "text">>();
  const sounds = new Map<string, { bytes: string; seconds: number; state: Reading["state"] }>();

  page.on("response", async (response) => {
    const voiceId = /\/api\/voices\/(\d+)\/speech$/.exec(response.url())?.[1];
    if (!voiceId || !response.ok()) return;
    const { text } = response.request().postDataJSON() as { text: string };
    // The answer is gone when the page was left meanwhile; then it is not played either.
    const audio = await response.body().catch(() => undefined);
    if (audio) speeches.set(audio.toString("latin1"), { voiceId: Number(voiceId), text });
  });
  await page.exposeFunction("reportSound", (event: SoundEvent) => {
    if (event.state === "playing") {
      sounds.set(event.id, event);
    } else {
      const sound = sounds.get(event.id);
      // A sound that has ended can still be stopped, which changes nothing.
      if (sound?.state === "playing") sound.state = event.state;
    }
  });
  await page.addInitScript(reportSounds);

  return {
    heard: () =>
      [...sounds.values()].map(({ bytes, seconds, state }) => ({
        ...(speeches.get(bytes) ?? { voiceId: 0, text: "not an answer of the app" }),
        seconds: Math.round(seconds * 10) / 10,
        state,
      })),
  };
}

/** Runs in the page: reports each sound that begins, ends and is stopped to `reportSound`. */
function reportSounds() {
  const report = (event: SoundEvent) =>
    (window as unknown as { reportSound: (event: SoundEvent) => void }).reportSound(event);
  const decodedFrom = new WeakMap<AudioBuffer, string>();
  const ids = new WeakMap<AudioScheduledSourceNode, string>();
  const { decodeAudioData } = BaseAudioContext.prototype;
  const { start, stop } = AudioBufferSourceNode.prototype;

  BaseAudioContext.prototype.decodeAudioData = async function (data) {
    // Read first: decoding takes the bytes away.
    const bytes = Array.from(new Uint8Array(data), (byte) => String.fromCharCode(byte)).join("");
    const buffer = await decodeAudioData.call(this, data);
    decodedFrom.set(buffer, bytes);
    return buffer;
  };
  AudioBufferSourceNode.prototype.start = function (...when) {
    const id = crypto.randomUUID();
    ids.set(this, id);
    this.addEventListener("ended", () => report({ id, state: "ended" }));
    report({
      id,
      state: "playing",
      bytes: decodedFrom.get(this.buffer!) ?? "",
      seconds: this.buffer!.duration,
    });
    start.apply(this, when);
  };
  AudioBufferSourceNode.prototype.stop = function (...when) {
    report({ id: ids.get(this)!, state: "stopped" });
    stop.apply(this, when);
  };
}
