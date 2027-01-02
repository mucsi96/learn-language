// The AI providers' stand-in in the test pod (mock_ai/server.mjs): what the
// models answer, and what they were asked.
import { getAccessToken } from "./auth.ts";
import type { StoryWord } from "./db.ts";
import type { Picture } from "./pictures.ts";
import { pod } from "./pod.ts";
import type { AccountVoice } from "./voices.ts";

/** Forgets every arranged answer and every request. A model without an arranged answer fails. */
export function resetAi(): Promise<void> {
  return post("reset");
}

/** Makes every chat model answer with these scene descriptions, or only when asked for scenes of `subject`, a sentence or a context. */
export function answerScenes(scenes: string[], subject?: string): Promise<void> {
  const text = JSON.stringify({ scenes });
  return subject === undefined ? answerText(text) : post("control", { scenes: { [subject]: text } });
}

/**
 * Makes every chat model answer with this text when nothing else is arranged for what it is asked, or only `model`,
 * by the provider's name for it, whatever it is asked.
 */
export function answerText(text: string, model?: string): Promise<void> {
  return post("control", model === undefined ? { text } : { modelTexts: { [model]: text } });
}

/** A word that a model finds in pictures of a page, and its forms and examples, if it has any. */
export type FoundWord = { word: string; forms?: string[]; examples?: string[] };

/** Makes every chat model find these words in pictures of a page, or only `model`, by the provider's name for it. */
export function answerWords(words: FoundWord[], model?: string): Promise<void> {
  const complete = words.map(({ word, forms = [], examples = [] }) => ({ word, forms, examples }));
  return answerText(JSON.stringify({ words: complete }), model);
}

/** Makes every model find exactly `words`. */
export const findWords = (...words: string[]) => answerWords(words.map((word) => ({ word })));

/** Makes every chat model find these sentences in pictures of a page, or only `model`, by the provider's name for it. */
export function answerSentences(sentences: string[], model?: string): Promise<void> {
  return answerText(JSON.stringify({ sentences }), model);
}

/** Makes every chat model answer with exactly `verdict` as JSON when asked to judge the typed answer `typed`. */
export function judgeAnswer(typed: string, verdict: { correct: boolean; explanation?: string }): Promise<void> {
  return post("control", { checks: { [typed]: JSON.stringify(verdict) } });
}

/**
 * What models answer about drafts: the word type and gender of each German word, the speaker of each German sentence,
 * and by language the translation of each German text.
 */
export type DraftAnswers = Partial<
  Record<"wordType" | "gender" | "speaker" | "hungarian" | "swissGerman" | "english", Record<string, string>>
>;

/**
 * Makes every chat model answer questions about drafts with `answers`, or only `model`. A text arranged before
 * keeps its answer until another one is arranged for it; a model without any answer to a question fails.
 */
export function answerDrafts(answers: DraftAnswers, model?: string): Promise<void> {
  return post("control", { drafts: [{ model, answers }] });
}

/** Makes every chat model answer that no speaker is clear for each sentence of a draft without an arranged speaker. */
export function findNoSpeakers(): Promise<void> {
  return post("control", { otherSpeakers: "UNCLEAR" });
}

/** A new word and a card that a model takes for the same concept, each by its card identifier, and why. */
export type DuplicatePair = { newWord: string; card: string; reason: string };

/** Makes every chat model answer that exactly these are duplicates, or only `model`, by the provider's name for it. */
export function answerDuplicates(duplicates: DuplicatePair[], model?: string): Promise<void> {
  return post("control", { duplicates: [{ model, text: JSON.stringify({ duplicates }) }] });
}

/** What a model tells of the grammar lesson on a photo. */
export type Lesson = { title: string; level: string; summary: string; examples: string[] };

/** A lesson for tests that are not about what it teaches. */
const seinLesson: Lesson = {
  title: 'Konjugation von "sein" im Präsens',
  level: "A1",
  summary:
    'Die Lektion behandelt die Konjugation des Verbs "sein" im Präsens und die Verwendung der Personalpronomen als Subjekt.',
  examples: ["Das ist Paco.", "Das ist Frau Wachter.", "ich bin", "du bist"],
};

/** Makes every chat model describe the lesson on a photo as `lesson`, or only `model`, by the provider's name for it. */
export function answerLesson(lesson: Lesson = seinLesson, model?: string): Promise<void> {
  return post("control", { lesson: [{ model, text: JSON.stringify(lesson) }] });
}

/** A new sentence with its gaps in square brackets that a model writes for a lesson, with its hint unless it needs none. */
export type Exercise = { sentence: string; hint?: string };

/** Makes every chat model write these sentences for a lesson, or only `model`, by the provider's name for it. */
export function answerExercises(exercises: Exercise[], model?: string): Promise<void> {
  // Models always answer a hint, an empty one where none is needed.
  const answer = { exercises: exercises.map(({ sentence, hint = "" }) => ({ sentence, hint })) };
  return post("control", { exercises: [{ model, text: JSON.stringify(answer) }] });
}

/** Makes every chat model find these words in a story, or only `model`, by the provider's name for it. */
export function answerVocabulary(vocabulary: StoryWord[], model?: string): Promise<void> {
  return post("control", { vocabulary: [{ model, text: JSON.stringify({ vocabulary }) }] });
}

/**
 * Holds back chat answers from now on until they are released: of a model, to what is asked for, such as `hungarian`,
 * `gender`, `duplicates`, `lesson`, `exercises` or `vocabulary`, or about a text, such as the whole text of a story.
 */
export function holdAnswers(name: string): Promise<void> {
  return post("hold", { name });
}

/** Lets the chat answers held back under `name` go. */
export function releaseAnswers(name: string): Promise<void> {
  return post("release", { name });
}

/** Makes the image model draw `picture`, by the provider's name for it, such as `gpt-image-2.6-flare`. */
export function drawPicture(model: string, picture: Picture): Promise<void> {
  return post("control", { pictures: { [model]: picture.png.toString("base64") } });
}

/** Makes every image model draw `picture` when asked for exactly this scene, in place of the model's own picture. */
export function drawScene(scene: string, picture: Picture): Promise<void> {
  return post("control", { scenePictures: { [scene]: picture.png.toString("base64") } });
}

/** Holds back pictures from now on until they are released: by an image model, by the provider's name for it, or of a scene. */
export function holdPictures(modelOrScene: string): Promise<void> {
  return post("hold", { name: modelOrScene });
}

/** Lets the image model draw again, or the scene be drawn, first what was held back. */
export function releasePictures(modelOrScene: string): Promise<void> {
  return post("release", { name: modelOrScene });
}

/** Makes these the voices of the learner's ElevenLabs account, in this order. It has none until then. */
export function offerVoices(voices: AccountVoice[]): Promise<void> {
  return post("control", { voices });
}

/** Makes ElevenLabs answer every request for the account's voices with a failure. */
export function failVoices(): Promise<void> {
  return post("control", { voices: null });
}

/**
 * Makes the voices read every text as a tone of `sound` seconds, with `before` and `after` seconds of silence
 * around it. Each voice and text has a tone of its own.
 */
export function answerSpeech({ before = 0, sound = 0.2, after = 0 } = {}): Promise<void> {
  return post("control", { speech: { before, sound, after } });
}

/** Has reading refused by these voices, by their identifier at their provider, and of exactly these texts, in place of those before. */
export function refuseSpeech(voiceIdsAndTexts: string[]): Promise<void> {
  return post("control", { refusedSpeech: voiceIdsAndTexts });
}

/** How a provider refuses a call: its status and JSON, or by closing the connection without an answer. */
export type Refusal = { status: number; body: object } | "no answer";

/**
 * Has calls refused from now on with exactly `refusal`: those to a model or a voice, by the provider's name for it,
 * those to read a text or to draw a scene, those about a draft, by what is asked for, such as `hungarian` or `gender`, or by a text asked
 * about, those for the words of one story, by its whole text, with the name `duplicates`, `lesson`, `exercises` or `vocabulary` those for duplicates, for the lesson on a
 * photo, for the sentences for it or for the words of a story, or with the name `voices` those for the list of voices of the ElevenLabs account.
 */
export function refuseWork(name: string, refusal: Refusal): Promise<void> {
  return post("control", { refusals: { [name]: refusal } });
}

/** Ends what `refuseWork` arranged for `name`. */
export function acceptWork(name: string): Promise<void> {
  return post("control", { refusals: { [name]: null } });
}

/** Holds back what is read from now on until it is released: by a voice, by its identifier at its provider, or of a text. */
export function holdSpeech(voiceIdOrText: string): Promise<void> {
  return post("hold", { name: voiceIdOrText });
}

/** Lets the voice or the text be heard again, first what was held back. */
export function releaseSpeech(voiceIdOrText: string): Promise<void> {
  return post("release", { name: voiceIdOrText });
}

/** Makes OpenAI transcribe every recording as `text`. Until then transcribing fails. */
export function answerTranscription(text: string): Promise<void> {
  return post("control", { transcription: text });
}

/** What an image model reports to have used for one picture. */
export type PictureTokens = { textInput: number; imageInput: number; output: number };

/** What a chat model reports to have used for one answer, each provider in its own way. */
export type ChatTokens = { input: number; answer: number; thinking: number };

/** Makes every chat model report the `chat` tokens for each answer, and every image model the `picture` tokens for each picture. */
export function useTokens({ chat, picture }: { chat?: ChatTokens; picture?: PictureTokens }): Promise<void> {
  return post("control", { chatTokens: chat, pictureTokens: picture });
}

/**
 * Has pictures made for a sentence as the app does, for tests about the AI calls and not the page.
 * The calls follow in the background, so what they lead to has to be polled for.
 */
export async function makePictures(sentence: string): Promise<void> {
  const response = await postJsonToApp("image-generation-jobs", { sentence });
  if (!response.ok) throw new Error(`Making pictures failed: ${response.status}`);
}

/**
 * Has the learner's voice with this identifier read `text` as the app does, for tests about the AI calls and
 * not the page. The call is logged by the time this returns.
 */
export async function readAloud(voiceId: number, text: string): Promise<void> {
  const response = await postJsonToApp(`voices/${voiceId}/speech`, { text });
  if (!response.ok) throw new Error(`Reading aloud failed: ${response.status}`);
}

/**
 * Asks to transcribe `recording`, or nothing at all, as the app does, for tests about the server and not the
 * page: signed in with `token`, or as the usual learner.
 */
export async function transcribe(recording: Blob | undefined, token?: string): Promise<Response> {
  return postToApp("transcription", recording, token ?? (await getAccessToken()));
}

/** Posts `body` as JSON to `/api/<path>` as the app does, signed in as the usual learner. */
async function postJsonToApp(path: string, body: object): Promise<Response> {
  const json = new Blob([JSON.stringify(body)], { type: "application/json" });
  return postToApp(path, json, await getAccessToken());
}

/** Posts `body` with its content type to `/api/<path>` as the app does, signed in with `token`. */
function postToApp(path: string, body: Blob | undefined, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body,
  });
}

/**
 * A request to a provider: the path under the mock, which starts with the provider's name, and the JSON sent, or
 * what was sent with a recording.
 */
export type AiRequest = { path: string; body: Record<string, unknown> };

/** Every request the providers got with a valid key, in the order they came. */
export async function aiRequests(): Promise<AiRequest[]> {
  return recorded<AiRequest>("requests");
}

/** A recording OpenAI was asked to transcribe: by which model, as which languages, and what file it was given. */
export type TranscriptionRequest = {
  model: string;
  languages: string[];
  /** The file's name and content type, and the format that its first bytes tell, such as `WebM`. */
  file: { name: string; contentType: string; format: string };
};

/** Every recording OpenAI was asked to transcribe, in the order the requests came. */
export async function transcriptionRequests(): Promise<TranscriptionRequest[]> {
  const requests = await aiRequests();
  return requests
    .filter(({ path }) => path === "/openai/v1/audio/transcriptions")
    .map(({ body }) => body as TranscriptionRequest);
}

/** A translation a chat model was asked for: into which language, such as `swissGerman`, of which texts, and the whole prompt. */
export type TranslationRequest = { language: string; texts: string[]; prompt: string };

/** Every translation the chat models were asked for, one per model, in the order the requests came. */
export async function translationRequests(): Promise<TranslationRequest[]> {
  return recorded<TranslationRequest>("translations");
}

/** A question for the speaker of a draft's sentence: the sentence, and the whole prompt. */
export type SpeakerRequest = { sentence: string; prompt: string };

/** Every question for a speaker the chat models were asked, one per model, in the order the requests came. */
export async function speakerRequests(): Promise<SpeakerRequest[]> {
  return recorded<SpeakerRequest>("speakers");
}

/** A question for scenes that pictures show: what it hands over to illustrate, and the whole prompt. */
export type SceneRequest = { material: { sentence: string } | { context: string }; prompt: string };

/** Every question for scenes the chat models were asked, in the order the requests came. */
export async function sceneRequests(): Promise<SceneRequest[]> {
  return recorded<SceneRequest>("scenes");
}

/** The scenes that image models were asked to draw so far, in the order they were asked. */
export async function drawnScenes(): Promise<string[]> {
  const requests = await aiRequests();
  return requests
    .filter(({ path }) => path === "/openai/v1/images/generations")
    .map(({ body }) => String(body.prompt).split("Scene: ")[1]);
}

/** A question for the words or the sentences in pictures of a page: who was asked, the whole prompt, and the pictures, each as base64. */
export type PageRequest = { model: string; prompt: string; pictures: { mimeType: string; data: string }[] };

/** Every question for words in pictures the chat models were asked, one per model, in the order the requests came. */
export async function wordRequests(): Promise<PageRequest[]> {
  return recorded<PageRequest>("word-requests");
}

/** Every question for sentences in pictures the chat models were asked, one per model, in the order the requests came. */
export async function sentenceRequests(): Promise<PageRequest[]> {
  return recorded<PageRequest>("sentence-requests");
}

/** A question for duplicates: who was asked, the new words and the cards to compare, and the whole prompt. */
export type DuplicateRequest = { model: string; newWords: ComparedWord[]; cards: ComparedWord[]; prompt: string };

/** What a question for duplicates tells of a new word or a card: a card can lack all but its identifier. */
export type ComparedWord = { id: string; word?: string; hungarian?: string };

/** Every question for duplicates the chat models were asked, one per model, in the order the requests came. */
export async function duplicateRequests(): Promise<DuplicateRequest[]> {
  return recorded<DuplicateRequest>("duplicate-requests");
}

/** A question for the lesson on a photo or for sentences about it: who was asked, the whole prompt, and the pictures, each as base64. */
export type PhotoRequest = PageRequest;

/** Every question the chat models were asked to get from a photo to sentences, in the order the requests came. */
export async function photoRequests(): Promise<PhotoRequest[]> {
  return recorded<PhotoRequest>("photo-requests");
}

/** A question for the words of a story: who was asked, the text it was given, and the whole prompt. */
export type StoryRequest = { model: string; story: string; prompt: string };

/** Every question for the words of a story the chat models were asked, in the order the requests came. */
export async function storyRequests(): Promise<StoryRequest[]> {
  return recorded<StoryRequest>("story-requests");
}

/** What the mock recorded under `/<endpoint>`. */
async function recorded<T>(endpoint: string): Promise<T[]> {
  const response = await fetch(`${pod.aiUrl}/${endpoint}`);
  if (!response.ok) throw new Error(`Mock AI ${endpoint} failed: ${response.status}`);
  return (await response.json()) as T[];
}

/** Posts `settings` to the mock's control endpoint `/<endpoint>`. */
async function post(endpoint: string, settings: unknown = {}): Promise<void> {
  const response = await fetch(`${pod.aiUrl}/${endpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(settings),
  });
  if (!response.ok) throw new Error(`Mock AI ${endpoint} failed: ${response.status}`);
}
