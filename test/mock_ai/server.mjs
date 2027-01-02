// Stands in for the AI providers in the test pod, in the shape of their real
// answers. Each provider is served under its own name, such as /openai. The
// tests say what is answered (POST /control) and read what was asked
// (GET /requests, GET /translations for the drafts' texts, GET /speakers for who
// says their sentences, GET /scenes for what pictures show, GET /word-requests
// for the words in pictures of a page, GET /sentence-requests for the sentences in
// them, GET /duplicate-requests for words that may have a card already,
// GET /photo-requests for the lesson on a photo and the exercises for it, and
// GET /story-requests for the words of a story); until they say it, a call is
// refused with 503, and the account at ElevenLabs has no voices.
// They can also have a call refused in the provider's own words, or not answered.
// POST /hold and POST /release decide when a model or a voice answers, or when a
// scene is drawn.
import { createServer } from "node:http";

const port = 8154;

/**
 * @type {{
 *   text?: string,
 *   modelTexts: Record<string, string>,
 *   scenes: Record<string, string>,
 *   checks: Record<string, string>,
 *   drafts: { model?: string, answers: Record<string, Record<string, string>> }[],
 *   otherSpeakers?: string,
 *   duplicates: { model?: string, text: string }[],
 *   lesson: { model?: string, text: string }[],
 *   exercises: { model?: string, text: string }[],
 *   vocabulary: { model?: string, text: string }[],
 *   chatTokens: { input: number, answer: number, thinking: number },
 *   pictures: Record<string, string>,
 *   scenePictures: Record<string, string>,
 *   pictureTokens: { textInput: number, imageInput: number, output: number },
 *   speech?: { before: number, sound: number, after: number },
 *   refusedSpeech: string[],
 *   transcription?: string,
 *   refusals: Record<string, { status: number, body: object } | "no answer" | null>,
 *   voices: { id: string, name: string, category: string, verifiedLanguages: string[], labelLanguage?: string }[] | null,
 * }}
 */
let answers;
/** @type {{ path: string, body: any }[]} */
let requests;
/** @type {{ language: string, texts: string[], prompt: string }[]} */
let translations;
/** @type {{ sentence: string, prompt: string }[]} */
let speakerRequests;
/** @type {{ material: { sentence: string } | { context: string }, prompt: string }[]} */
let sceneRequests;
/** @type {{ model: string, prompt: string, pictures: { mimeType: string, data: string }[] }[]} */
let wordRequests;
/** @type {{ model: string, prompt: string, pictures: { mimeType: string, data: string }[] }[]} */
let sentenceRequests;
/** @type {{ model: string, newWords: object[], cards: object[], prompt: string }[]} */
let duplicateRequests;
/** @type {{ model: string, prompt: string, pictures: { mimeType: string, data: string }[] }[]} */
let photoRequests;
/** @type {{ model: string, story: string, prompt: string }[]} */
let storyRequests;
/**
 * What is held back until it is released: the answers of a model or a voice, by
 * the provider's name for it, what any voice reads, by the text, what any image
 * model draws, by the scene, or the answers about a draft, by what is asked for,
 * such as `hungarian` or `gender`, or by a text asked about, such as a typed answer
 * or a whole story, or those about duplicates, under `duplicates`, the lesson on a photo, under
 * `lesson`, the exercises for it, under `exercises`, or the words of a story, under
 * `vocabulary`.
 * @type {Map<string, PromiseWithResolvers<void>>}
 */
const held = new Map();

/** Waits until nothing is held back under any of `names`. */
const released = (...names) => Promise.all(names.map((name) => held.get(name)?.promise));

/** Lets the answers held back under `name` go. */
function release(name) {
  held.get(name)?.resolve();
  held.delete(name);
}

/** Forgets every answer and request. Answers still held back become refusals. */
function reset() {
  answers = {
    modelTexts: {},
    scenes: {},
    checks: {},
    drafts: [],
    duplicates: [],
    lesson: [],
    exercises: [],
    vocabulary: [],
    chatTokens: { input: 150, answer: 30, thinking: 20 },
    pictures: {},
    scenePictures: {},
    pictureTokens: { textInput: 20, imageInput: 0, output: 439 },
    refusedSpeech: [],
    refusals: {},
    voices: [],
  };
  requests = [];
  translations = [];
  speakerRequests = [];
  sceneRequests = [];
  wordRequests = [];
  sentenceRequests = [];
  duplicateRequests = [];
  photoRequests = [];
  storyRequests = [];
  [...held.keys()].forEach(release);
}
reset();

/**
 * How the provider refuses the call, if that was arranged for one of `names`: a
 * model, a voice, a text to read, a scene to draw, what is asked for about a
 * draft, such as `hungarian`, or a text or a story asked about, `duplicates`, `lesson`,
 * `exercises` or `vocabulary` for the question for them, or `voices` for
 * ElevenLabs' list of voices.
 */
function arrangedRefusal(...names) {
  const refused = names.map((name) => answers.refusals[name]).find((candidate) => candidate);
  return refused === "no answer" ? { unanswered: true } : refused;
}

// In every chat answer the text comes after what the model thought.

/** The Responses API of OpenAI and xAI, which differ in what they count as `outputTokens`. */
function responsesApi(model, text, outputTokens) {
  const { input, answer, thinking } = answers.chatTokens;
  return ok({
    id: "resp_1",
    object: "response",
    status: "completed",
    model,
    output: [
      { id: "rs_1", type: "reasoning", summary: [] },
      {
        id: "msg_1",
        type: "message",
        status: "completed",
        role: "assistant",
        content: [{ type: "output_text", annotations: [], text }],
      },
    ],
    usage: {
      input_tokens: input,
      input_tokens_details: { cached_tokens: 0 },
      output_tokens: outputTokens,
      output_tokens_details: { reasoning_tokens: thinking },
      total_tokens: input + answer + thinking,
    },
  });
}

/** OpenAI counts thinking among the output tokens. */
const openAiChat = (model, text) =>
  responsesApi(model, text, answers.chatTokens.answer + answers.chatTokens.thinking);

/** xAI leaves thinking out of the output tokens; only the total has it. */
const xaiChat = (model, text) => responsesApi(model, text, answers.chatTokens.answer);

/** Anthropic's Messages API counts thinking among the output tokens. */
function anthropicChat(model, text) {
  const { input, answer, thinking } = answers.chatTokens;
  return ok({
    id: "msg_1",
    type: "message",
    role: "assistant",
    model,
    content: [
      { type: "thinking", thinking: "Which scenes fit?", signature: "c2lnbmF0dXJl" },
      { type: "text", text },
    ],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: {
      input_tokens: input,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
      output_tokens: answer + thinking,
    },
  });
}

/** Google's Gemini API counts thinking on its own, and leaves the count out when there was none. */
function geminiChat(_model, text) {
  const { input, answer, thinking } = answers.chatTokens;
  return ok({
    candidates: [
      {
        index: 0,
        finishReason: "STOP",
        content: {
          role: "model",
          parts: [{ text: "Which scenes fit?", thought: true }, { text }],
        },
      },
    ],
    usageMetadata: {
      promptTokenCount: input,
      candidatesTokenCount: answer,
      ...(thinking > 0 && { thoughtsTokenCount: thinking }),
      totalTokenCount: input + answer + thinking,
    },
  });
}

/**
 * OpenAI's Images API. The pictures are PNGs, whatever format was asked for. A
 * scene with a picture of its own, named in the prompt's last line, is drawn
 * alike by every model.
 */
async function openAiPicture({ model, prompt }) {
  const scene = prompt.split("\n").at(-1).match(/^Scene: (.*)$/)?.[1];
  await released(model, scene);
  const refused = arrangedRefusal(model, scene);
  if (refused) return refused;
  const picture = answers.scenePictures[scene] ?? answers.pictures[model];
  if (picture === undefined) return refusal(503, `No picture was arranged for ${model}`);
  const { textInput, imageInput, output } = answers.pictureTokens;
  const input = textInput + imageInput;
  return ok({
    created: 1767225600,
    background: "opaque",
    output_format: "png",
    quality: "medium",
    size: "1024x1024",
    data: [{ b64_json: picture }],
    usage: {
      input_tokens: input,
      input_tokens_details: { text_tokens: textInput, image_tokens: imageInput },
      output_tokens: output,
      total_tokens: input + output,
    },
  });
}

/** Fewer than any page the server asks for, so that it has to read them all. */
const voicesPerPage = 2;

/** ElevenLabs' list of the account's voices, one page at a time. It is not among the recorded requests. */
function elevenLabsVoices(headers, query) {
  if (headers["xi-api-key"] !== "test-elevenlabs-key") return refusal(401, "Incorrect xi-api-key provided");
  const refused = arrangedRefusal("voices");
  if (refused) return refused;
  if (answers.voices === null) return refusal(503, "The voices were arranged to fail");
  // The token is opaque to the server: here, where the page starts.
  const start = Number(Buffer.from(query.get("next_page_token") ?? "", "base64").toString());
  const end = start + voicesPerPage;
  const hasMore = end < answers.voices.length;
  return ok({
    voices: answers.voices.slice(start, end).map(({ id, name, category, verifiedLanguages, labelLanguage }) => ({
      voice_id: id,
      name,
      category,
      labels: { accent: "standard", ...(labelLanguage && { language: labelLanguage }) },
      verified_languages: verifiedLanguages.map((language) => ({
        language,
        model_id: "eleven_multilingual_v2",
        accent: "standard",
      })),
    })),
    has_more: hasMore,
    total_count: 0,
    next_page_token: hasMore ? Buffer.from(String(end)).toString("base64") : null,
  });
}

/** Of the raw audio both speech providers answer with: 16-bit mono samples. */
const samplesPerSecond = 24_000;

/** The arranged silence, tone and silence. The tone's pitch follows from `voice` and `text`. */
function speech(voice, text) {
  const { before, sound, after } = answers.speech;
  const hash = [...`${voice}: ${text}`].reduce((sum, character) => (sum * 31 + character.codePointAt(0)) % 9973, 0);
  const pitch = 220 + (hash % 660);
  const samples = (seconds) => Math.round(seconds * samplesPerSecond);
  const tone = Int16Array.from(
    { length: samples(sound) },
    (_, index) => 8000 * Math.sin((2 * Math.PI * pitch * index) / samplesPerSecond),
  );
  const audio = new Int16Array(samples(before) + tone.length + samples(after));
  audio.set(tone, samples(before));
  return Buffer.from(audio.buffer);
}

/** Why `voice` does not read `text`, if it does not. */
function speechRefusal(voice, text) {
  const refused = arrangedRefusal(voice, text);
  if (refused) return refused;
  if (answers.speech === undefined) return refusal(503, "No speech was arranged");
  if ([voice, text].some((name) => answers.refusedSpeech.includes(name)))
    return refusal(400, "The voice or the text was arranged to be refused");
}

/** ElevenLabs' speech: nothing but the samples. The voice is in the path. */
async function elevenLabsSpeech({ text }, { path, query }) {
  const voice = decodeURIComponent(path.split("/").at(-1));
  await released(voice, text);
  const refused = speechRefusal(voice, text);
  if (refused) return refused;
  if (query.get("output_format") !== "pcm_24000") return refusal(400, "Only pcm_24000 is stood in for");
  return { status: 200, audio: speech(voice, text) };
}

/** Google's Gemini API answers with the samples as text. The voice is in the request. */
async function geminiSpeech({ contents, generationConfig }) {
  const { voiceName } = generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig;
  const prompt = contents[0].parts[0].text;
  // The text to read is the last line, after the directions.
  const text = prompt.split("\n").at(-1);
  await released(voiceName, text);
  const refused = speechRefusal(voiceName, text);
  if (refused) return refused;
  const data = speech(voiceName, prompt).toString("base64");
  return ok({
    candidates: [
      {
        index: 0,
        finishReason: "STOP",
        content: { role: "model", parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data } }] },
      },
    ],
  });
}

/** OpenAI's Transcriptions API. It answers the arranged text, whatever is said in the recording. */
async function openAiTranscription({ model }) {
  await released(model);
  const refused = arrangedRefusal(model);
  if (refused) return refused;
  if (answers.transcription === undefined) return refusal(503, "No transcription was arranged");
  return ok({ text: answers.transcription, languages: ["hu"] });
}

const ok = (body) => ({ status: 200, body });
const refusal = (status, message) => ({ status, body: { error: { message } } });

// A question with pictures has them before its text, each as base64.

/** A question to OpenAI or xAI. */
function responsesQuestion({ model, input, text }) {
  const parts = typeof input === "string" ? [{ type: "input_text", text: input }] : input[0].content;
  return {
    model,
    prompt: parts.find(({ type }) => type === "input_text").text,
    pictures: parts
      .filter(({ type }) => type === "input_image")
      .map(({ image_url }) => {
        const [, mimeType, data] = image_url.match(/^data:([^;]+);base64,(.+)$/);
        return { mimeType, data };
      }),
    schema: text.format.schema,
  };
}

/** A question to Anthropic. */
function messagesQuestion({ model, messages, output_config }) {
  const { content } = messages[0];
  const blocks = typeof content === "string" ? [{ type: "text", text: content }] : content;
  return {
    model,
    prompt: blocks.find(({ type }) => type === "text").text,
    pictures: blocks
      .filter(({ type }) => type === "image")
      .map(({ source }) => ({ mimeType: source.media_type, data: source.data })),
    schema: output_config.format.schema,
  };
}

/** A question to Google, which has the model in the path. */
function generateContentQuestion({ contents, generationConfig }, { path }) {
  const { parts } = contents[0];
  return {
    model: path.match(/([^/]+):generateContent$/)[1],
    prompt: parts.find(({ text }) => text !== undefined).text,
    pictures: parts.flatMap(({ inlineData }) => (inlineData ? [inlineData] : [])),
    schema: generationConfig.responseFormat.text.schema,
  };
}

/** What a question is about: its last line, if that is JSON. */
function materialOf(prompt) {
  const lastLine = prompt.split("\n").at(-1);
  return lastLine.startsWith("{") ? JSON.parse(lastLine) : undefined;
}

/**
 * What a question about a draft asks for: the one property of its answer, such
 * as `hungarian`, `wordType` or `speaker`, and the texts it is asked of. Its
 * material is the card, with the texts to translate if it asks for a translation,
 * or only the sentence whose speaker it asks for.
 */
function draftAsked({ word, sentence, translate }, schema) {
  const property = Object.keys(schema.properties)[0];
  return { property, texts: translate ?? [word ?? sentence], isTranslation: translate !== undefined };
}

/**
 * The model's answer: a list of translations, without the texts none was
 * arranged for, or one value about the word or the sentence. The one arranged
 * last counts, and for a speaker nobody arranged the one of all other sentences.
 */
function arrangedAnswer(model, { property, texts, isTranslation }) {
  const values = texts.flatMap((text) => {
    const arranged = answers.drafts.findLast(
      (draft) => (draft.model ?? model) === model && draft.answers[property]?.[text] !== undefined,
    );
    const value = arranged?.answers[property][text] ?? (property === "speaker" ? answers.otherSpeakers : undefined);
    return value === undefined ? [] : [value];
  });
  return values.length > 0 ? JSON.stringify({ [property]: isTranslation ? values : values[0] }) : undefined;
}

/**
 * Questions with one arranged answer whatever they are about, by its name, and the
 * property that only their answer has.
 */
const namedQuestions = {
  duplicates: "duplicates",
  lesson: "title",
  exercises: "exercises",
  vocabulary: "vocabulary",
};

/** The model's answer to the question `name` of these: the one arranged last for it or for every model. */
const arrangedByName = (model, name) =>
  answers[name].findLast((arranged) => (arranged.model ?? model) === model)?.text;

/**
 * Answers the question that `read` finds in a request with `chat`, once the
 * tests have said what the chat models answer.
 */
const arranged = (read, chat) => async (body, address) => {
  const { model, prompt, pictures, schema } = read(body, address);
  const material = materialOf(prompt);
  // Only a question to judge a typed answer has one.
  const typed = material?.learnerAnswer;
  // Other questions can be about a sentence, too, so the answer asked for tells them apart.
  const asksForScenes = "scenes" in schema.properties;
  if (asksForScenes) sceneRequests.push({ material, prompt });
  if ("words" in schema.properties) wordRequests.push({ model, prompt, pictures });
  if ("sentences" in schema.properties) sentenceRequests.push({ model, prompt, pictures });
  const named = Object.keys(namedQuestions).find((name) => namedQuestions[name] in schema.properties);
  if (named === "duplicates") duplicateRequests.push({ model, ...material, prompt });
  if (named === "lesson" || named === "exercises") photoRequests.push({ model, prompt, pictures });
  if (named === "vocabulary") storyRequests.push({ model, ...material, prompt });
  const isAboutDraft = material && typed === undefined && !asksForScenes && !named;
  const asked = isAboutDraft ? draftAsked(material, schema) : undefined;
  if (asked?.isTranslation) translations.push({ language: asked.property, texts: asked.texts, prompt });
  if (asked?.property === "speaker") speakerRequests.push({ sentence: asked.texts[0], prompt });
  const names = [
    model,
    ...(typed === undefined ? [] : [typed]),
    ...(asked ? [asked.property, ...asked.texts] : []),
    ...(named ? [named] : []),
    ...(named === "vocabulary" ? [material.story] : []),
  ];
  await released(...names);
  const refused = arrangedRefusal(...names);
  if (refused) return refused;
  const text =
    answers.modelTexts[model] ??
    answers.checks[typed] ??
    (named ? arrangedByName(model, named) : undefined) ??
    (asked ? arrangedAnswer(model, asked) : answers.scenes[material?.sentence ?? material?.context]) ??
    answers.text;
  return text === undefined ? refusal(503, "No chat answer was arranged") : chat(model, text);
};

const geminiAnswer = arranged(generateContentQuestion, geminiChat);

/** Google's models all share one path: a request says when it wants to hear the answer. */
const geminiContent = (body, address) =>
  body.generationConfig.responseModalities?.includes("AUDIO") ? geminiSpeech(body) : geminiAnswer(body, address);

/** What each provider answers, by path, and the headers it asks for. */
const providerRoutes = [
  {
    path: /^\/openai\/v1\/responses$/,
    headers: { authorization: "Bearer test-openai-key" },
    respond: arranged(responsesQuestion, openAiChat),
  },
  {
    path: /^\/openai\/v1\/images\/generations$/,
    headers: { authorization: "Bearer test-openai-key" },
    respond: openAiPicture,
  },
  {
    path: /^\/openai\/v1\/audio\/transcriptions$/,
    headers: { authorization: "Bearer test-openai-key" },
    respond: openAiTranscription,
  },
  {
    path: /^\/xai\/v1\/responses$/,
    headers: { authorization: "Bearer test-xai-key" },
    respond: arranged(responsesQuestion, xaiChat),
  },
  {
    path: /^\/anthropic\/v1\/messages$/,
    headers: { "x-api-key": "test-anthropic-key", "anthropic-version": "2026-10-21" },
    respond: arranged(messagesQuestion, anthropicChat),
  },
  {
    path: /^\/gemini\/v1beta\/models\/[^/:]+:generateContent$/,
    headers: { "x-goog-api-key": "test-gemini-key" },
    respond: geminiContent,
  },
  {
    path: /^\/elevenlabs\/v1\/text-to-speech\/[^/]+$/,
    headers: { "xi-api-key": "test-elevenlabs-key" },
    respond: elevenLabsSpeech,
  },
];

function answer(method, url, headers, body) {
  const { pathname: path, searchParams: query } = new URL(url, "http://mock-ai");
  const route = method === "POST" && providerRoutes.find((candidate) => candidate.path.test(path));
  if (route) {
    const wrong = Object.keys(route.headers).find((name) => headers[name] !== route.headers[name]);
    if (wrong) return refusal(401, `Incorrect ${wrong} provided`);
    requests.push({ path, body });
    return route.respond(body, { path, query });
  }
  switch (`${method} ${path}`) {
    case "GET /health":
      return ok({});
    case "GET /elevenlabs/v2/voices":
      return elevenLabsVoices(headers, query);
    case "GET /requests":
      return ok(requests);
    case "GET /translations":
      return ok(translations);
    case "GET /speakers":
      return ok(speakerRequests);
    case "GET /scenes":
      return ok(sceneRequests);
    case "GET /word-requests":
      return ok(wordRequests);
    case "GET /sentence-requests":
      return ok(sentenceRequests);
    case "GET /duplicate-requests":
      return ok(duplicateRequests);
    case "GET /photo-requests":
      return ok(photoRequests);
    case "GET /story-requests":
      return ok(storyRequests);
    case "POST /reset":
      reset();
      return ok({});
    case "POST /control":
      answers = {
        ...answers,
        ...body,
        modelTexts: { ...answers.modelTexts, ...body.modelTexts },
        scenes: { ...answers.scenes, ...body.scenes },
        checks: { ...answers.checks, ...body.checks },
        pictures: { ...answers.pictures, ...body.pictures },
        scenePictures: { ...answers.scenePictures, ...body.scenePictures },
        refusals: { ...answers.refusals, ...body.refusals },
        drafts: [...answers.drafts, ...(body.drafts ?? [])],
        duplicates: [...answers.duplicates, ...(body.duplicates ?? [])],
        lesson: [...answers.lesson, ...(body.lesson ?? [])],
        exercises: [...answers.exercises, ...(body.exercises ?? [])],
        vocabulary: [...answers.vocabulary, ...(body.vocabulary ?? [])],
      };
      return ok({});
    case "POST /hold":
      held.set(body.name, Promise.withResolvers());
      return ok({});
    case "POST /release":
      release(body.name);
      return ok({});
    default:
      return refusal(404, "Not found");
  }
}

/** What a request carries: JSON, or the form with a recording to transcribe. */
async function readBody(request) {
  const body = Buffer.concat(await request.toArray());
  const contentType = request.headers["content-type"] ?? "";
  if (contentType.startsWith("multipart/form-data")) return readRecordingForm(body, contentType);
  return body.length === 0 ? undefined : JSON.parse(body.toString());
}

/** The form's fields, and in place of the sound what the file says that it is and what it really is. */
async function readRecordingForm(body, contentType) {
  const form = await new Response(body, { headers: { "content-type": contentType } }).formData();
  const file = form.get("file");
  return {
    model: form.get("model"),
    languages: form.getAll("languages[]"),
    file: { name: file.name, contentType: file.type, format: soundFormat(Buffer.from(await file.arrayBuffer())) },
  };
}

/** The format that the first bytes of a recording tell. */
function soundFormat(sound) {
  if (sound.toString("hex", 0, 4) === "1a45dfa3") return "WebM";
  if (sound.toString("latin1", 4, 8) === "ftyp") return "MP4";
  if (sound.toString("latin1", 0, 4) === "OggS") return "Ogg";
  return "unknown";
}

const server = createServer(async (request, response) => {
  const { status, body, audio, unanswered } = await readBody(request).then(
    (content) => answer(request.method, request.url, request.headers, content),
    () => refusal(400, "The request is neither JSON nor a form with a file"),
  );
  if (unanswered) response.destroy();
  else if (audio) response.writeHead(status, { "content-type": "audio/pcm" }).end(audio);
  else response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
});
server.listen(port);

// As the container's first process, Node does not stop on SIGTERM by itself.
process.on("SIGTERM", () => process.exit(0));
