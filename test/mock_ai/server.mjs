// Stands in for the AI providers in the test pod, in the shape of their real
// answers. Each provider is served under its own name, such as /openai. The
// tests say what is answered (POST /control) and read what was asked
// (GET /requests); until they say it, a call is refused with 503. POST /hold and
// POST /release decide when an image model answers.
import { createServer } from "node:http";

const port = 8154;

/**
 * @type {{
 *   text?: string,
 *   chatTokens: { input: number, answer: number, thinking: number },
 *   pictures: Record<string, string>,
 *   pictureTokens: { textInput: number, imageInput: number, output: number },
 * }}
 */
let answers;
/** @type {{ path: string, body: any }[]} */
let requests;
/**
 * The image models whose answers are held back until they are released.
 * @type {Map<string, PromiseWithResolvers<void>>}
 */
const held = new Map();

/** Lets the held back answers of an image model go. */
function release(model) {
  held.get(model)?.resolve();
  held.delete(model);
}

/** Forgets every answer and request. Answers still held back become refusals. */
function reset() {
  answers = {
    chatTokens: { input: 150, answer: 30, thinking: 20 },
    pictures: {},
    pictureTokens: { textInput: 20, imageInput: 0, output: 439 },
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

const ok = (body) => ({ status: 200, body });
const refusal = (status, message) => ({ status, body: { error: { message } } });

/** Answers with `chat` once the tests have said what the chat models answer. */
const arranged = (chat) => (body) =>
  answers.text === undefined ? refusal(503, "No chat answer was arranged") : chat(body);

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
    respond: arranged(geminiChat),
  },
];

function answer(method, path, headers, body) {
  const route = method === "POST" && providerRoutes.find((candidate) => candidate.path.test(path));
  if (route) {
    const wrong = Object.keys(route.headers).find((name) => headers[name] !== route.headers[name]);
    if (wrong) return refusal(401, `Incorrect ${wrong} provided`);
    requests.push({ path, body });
    return route.respond(body);
  }
  switch (`${method} ${path}`) {
    case "GET /health":
      return ok({});
    case "GET /requests":
      return ok(requests);
    case "POST /reset":
      reset();
      return ok({});
    case "POST /control":
      answers = { ...answers, ...body, pictures: { ...answers.pictures, ...body.pictures } };
      return ok({});
    case "POST /hold":
      held.set(body.model, Promise.withResolvers());
      return ok({});
    case "POST /release":
      release(body.model);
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
  const { status, body } = await readJson(request).then(
    (json) => answer(request.method, request.url, request.headers, json),
    () => refusal(400, "The request is not JSON"),
  );
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
});
server.listen(port);

// As the container's first process, Node does not stop on SIGTERM by itself.
process.on("SIGTERM", () => process.exit(0));
