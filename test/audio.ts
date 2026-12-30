// Audio of cards to be heard, and what the browser plays: recorded where the app
// hands its sounds to the browser's Web Audio, so nothing of the app is stood in for.
import { expect, type Page, type Response } from "@playwright/test";
import { createCardAudio, findCardAudio, type CardAudio } from "./db.ts";
import { wav } from "./wav.ts";

/** How many texts `createSpokenAudio` has given a sound. */
let spokenTexts = 0;

/**
 * Adds an audio for each of `texts` to the card `cardId`, by default a short German one that is chosen for its
 * text, and returns their ids. Each is a tone of its own pitch, so that `listen` can tell them apart.
 */
export async function createSpokenAudio(
  cardId: string,
  texts: (Pick<CardAudio, "text"> & Partial<Omit<CardAudio, "sound">> & { seconds?: number })[],
): Promise<string[]> {
  const ids: string[] = [];
  for (const { language = "de", seconds = 0.2, ...audio } of texts) {
    const sound = wav(seconds, 200 + 10 * spokenTexts++);
    ids.push(await createCardAudio({ cardId, language, sound, ...audio }));
  }
  return ids;
}

/** How many seconds of sound the browser finds in a stored `sound`. It fails when the browser cannot play it. */
export function playableSeconds(page: Page, sound: Buffer): Promise<number> {
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
    const { duration } = await new OfflineAudioContext(1, 1, 24_000).decodeAudioData(bytes.buffer);
    return duration;
  }, sound.toString("base64"));
}

/** A text the browser has begun to play: a voice's preview, or an audio of a card. */
export type Reading = {
  text: string;
  /** Of a preview: the id of the learner's voice that reads it. */
  voiceId?: number;
  /** Of a card's audio: its language, and its voice's identifier at its provider. */
  language?: string;
  voice?: string;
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
  const speeches = new Map<string, Omit<Reading, "seconds" | "state">>();
  const sounds = new Map<string, { bytes: string; seconds: number; state: Reading["state"] }>();

  page.on("response", async (response) => {
    if (!response.ok()) return;
    const speech = await speechIn(response);
    if (!speech) return;
    // The answer is gone when the page was left meanwhile; then it is not played either.
    const audio = await response.body().catch(() => undefined);
    if (audio) speeches.set(audio.toString("latin1"), speech);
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
        ...(speeches.get(bytes) ?? { text: "not an answer of the app" }),
        seconds: Math.round(seconds * 10) / 10,
        state,
      })),
  };
}

/** What the app is given to play with `response`, if it is a voice's preview or an audio of a card. */
async function speechIn(response: Response): Promise<Omit<Reading, "seconds" | "state"> | undefined> {
  const voiceId = /\/api\/voices\/(\d+)\/speech$/.exec(response.url())?.[1];
  if (voiceId) {
    const { text } = response.request().postDataJSON() as { text: string };
    return { text, voiceId: Number(voiceId) };
  }
  const audioId = /\/api\/card-audio\/([^/]+)$/.exec(response.url())?.[1];
  const audio = audioId && (await findCardAudio(audioId));
  return audio ? { text: audio.text, language: audio.language, voice: audio.voiceId } : undefined;
}

/** Checks that exactly `readings` are heard, in this order, looking often enough not to miss a short one. */
export async function expectHeard(heard: () => Reading[], readings: Partial<Reading>[]): Promise<void> {
  await expect.poll(heard, { intervals: [50] }).toMatchObject(readings);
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
