// Stands in for the AI providers in the test pod, in the shape of their real
// answers. Each provider is served under its own name, such as /openai. The
// tests say what is answered (POST /control) and read what was asked
// (GET /requests); until they say it, a call is refused with 503, and the account
// at ElevenLabs has no voices. POST /hold and POST /release decide when an image
// model or a voice answers.
import { createServer } from "node:http";

const port = 8154;

/**
 * @type {{
 *   text?: string,
 *   chatTokens: { input: number, answer: number, thinking: number },
 *   pictures: Record<string, string>,
 *   pictureTokens: { textInput: number, imageInput: number, output: number },
 *   speech?: { before: number, sound: number, after: number },
 *   refusedSpeech: string[],
 *   voices: { id: string, name: string, category: string, verifiedLanguages: string[], labelLanguage?: string }[] | null,
 * }}
 */
let answers;
/** @type {{ path: string, body: any }[]} */
let requests;
/**
 * The image models and voices, by the provider's name for them, whose answers
 * are held back until they are released.
 * @type {Map<string, PromiseWithResolvers<void>>}
 */
const held = new Map();

/** Lets the held back answers of an image model or a voice go. */
function release(name) {
  held.get(name)?.resolve();
  held.delete(name);
}

/** Forgets every answer and request. Answers still held back become refusals. */
function reset() {
  answers = {
    chatTokens: { input: 150, answer: 30, thinking: 20 },
    pictures: {},
    pictureTokens: { textInput: 20, imageInput: 0, output: 439 },
    refusedSpeech: [],
    voices: [],
  };
  requests = [];
  [...held.keys()].forEach(release);
}
reset();

// In every chat answer the text comes after what the model thought.

/** The Responses API of OpenAI and xAI, which differ in what they count as `outputTokens`. */
function responsesApi(model, outputTokens) {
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
        content: [{ type: "output_text", annotations: [], text: answers.text }],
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
const openAiChat = ({ model }) =>
  responsesApi(model, answers.chatTokens.answer + answers.chatTokens.thinking);

/** xAI leaves thinking out of the output tokens; only the total has it. */
const xaiChat = ({ model }) => responsesApi(model, answers.chatTokens.answer);

/** Anthropic's Messages API counts thinking among the output tokens. */
function anthropicChat({ model }) {
  const { input, answer, thinking } = answers.chatTokens;
  return ok({
    id: "msg_1",
    type: "message",
    role: "assistant",
    model,
    content: [
      { type: "thinking", thinking: "Which scenes fit?", signature: "c2lnbmF0dXJl" },
      { type: "text", text: answers.text },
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
function geminiChat() {
  const { input, answer, thinking } = answers.chatTokens;
  return ok({
    candidates: [
      {
        index: 0,
        finishReason: "STOP",
        content: {
          role: "model",
          parts: [{ text: "Which scenes fit?", thought: true }, { text: answers.text }],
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

/** OpenAI's Images API. The pictures are PNGs, whatever format was asked for. */
async function openAiPicture({ model }) {
  await held.get(model)?.promise;
  const picture = answers.pictures[model];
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

/** Why `text` is not read, if it is not. */
function speechRefusal(text) {
  if (answers.speech === undefined) return refusal(503, "No speech was arranged");
  if (answers.refusedSpeech.includes(text)) return refusal(400, "The text was arranged to be refused");
}

/** ElevenLabs' speech: nothing but the samples. The voice is in the path. */
async function elevenLabsSpeech({ text }, { path, query }) {
  const voice = decodeURIComponent(path.split("/").at(-1));
  await held.get(voice)?.promise;
  const refused = speechRefusal(text);
  if (refused) return refused;
  if (query.get("output_format") !== "pcm_24000") return refusal(400, "Only pcm_24000 is stood in for");
  return { status: 200, audio: speech(voice, text) };
}

/** Google's Gemini API answers with the samples as text. The voice is in the request. */
async function geminiSpeech({ contents, generationConfig }) {
  const { voiceName } = generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig;
  await held.get(voiceName)?.promise;
  const prompt = contents[0].parts[0].text;
  // The text to read is the last line, after the directions.
  const refused = speechRefusal(prompt.split("\n").at(-1));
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

const ok = (body) => ({ status: 200, body });
const refusal = (status, message) => ({ status, body: { error: { message } } });

/** Answers with `chat` once the tests have said what the chat models answer. */
const arranged = (chat) => (body) =>
  answers.text === undefined ? refusal(503, "No chat answer was arranged") : chat(body);

/** Google's models all share one path: a request says when it wants to hear the answer. */
const geminiContent = (body) =>
  body.generationConfig.responseModalities?.includes("AUDIO") ? geminiSpeech(body) : arranged(geminiChat)(body);

/** What each provider answers, by path, and the headers it asks for. */
const providerRoutes = [
  {
    path: /^\/openai\/v1\/responses$/,
    headers: { authorization: "Bearer test-openai-key" },
    respond: arranged(openAiChat),
  },
  {
    path: /^\/openai\/v1\/images\/generations$/,
    headers: { authorization: "Bearer test-openai-key" },
    respond: openAiPicture,
  },
  {
    path: /^\/xai\/v1\/responses$/,
    headers: { authorization: "Bearer test-xai-key" },
    respond: arranged(xaiChat),
  },
  {
    path: /^\/anthropic\/v1\/messages$/,
    headers: { "x-api-key": "test-anthropic-key", "anthropic-version": "2026-10-21" },
    respond: arranged(anthropicChat),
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
    case "POST /reset":
      reset();
      return ok({});
    case "POST /control":
      answers = { ...answers, ...body, pictures: { ...answers.pictures, ...body.pictures } };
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

async function readJson(request) {
  const text = (await request.toArray()).join("");
  return text === "" ? undefined : JSON.parse(text);
}

const server = createServer(async (request, response) => {
  const { status, body, audio } = await readJson(request).then(
    (json) => answer(request.method, request.url, request.headers, json),
    () => refusal(400, "The request is not JSON"),
  );
  if (audio) response.writeHead(status, { "content-type": "audio/pcm" }).end(audio);
  else response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
});
server.listen(port);

// As the container's first process, Node does not stop on SIGTERM by itself.
process.on("SIGTERM", () => process.exit(0));
