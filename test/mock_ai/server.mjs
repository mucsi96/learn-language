// Stands in for the AI providers in the test pod, in the shape of their real
// answers. OpenAI is served under /openai. The tests say what is answered
// (POST /control) and read what was asked (GET /requests); until they say it,
// a call is refused with 503.
import { createServer } from "node:http";

const port = 8154;
const openAiKey = "test-openai-key";

/**
 * @type {{
 *   text?: string,
 *   pictures: Record<string, string>,
 *   pictureTokens: { textInput: number, imageInput: number, output: number },
 * }}
 */
let answers;
/** @type {{ path: string, body: any }[]} */
let requests;

/** Forgets every answer and request. */
function reset() {
  answers = { pictures: {}, pictureTokens: { textInput: 20, imageInput: 0, output: 439 } };
  requests = [];
}
reset();

/** OpenAI's Responses API: the answer's text comes after what the model thought. */
function openAiChat({ model }) {
  if (answers.text === undefined) return refusal(503, "No chat answer was arranged");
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
      input_tokens: 150,
      input_tokens_details: { cached_tokens: 0 },
      output_tokens: 50,
      output_tokens_details: { reasoning_tokens: 20 },
      total_tokens: 200,
    },
  });
}

/** OpenAI's Images API. The pictures are PNGs, whatever format was asked for. */
function openAiPicture({ model }) {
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

const providerRoutes = {
  "/openai/v1/responses": openAiChat,
  "/openai/v1/images/generations": openAiPicture,
};

function answer(method, path, authorization, body) {
  const provider = method === "POST" ? providerRoutes[path] : undefined;
  if (provider) {
    if (authorization !== `Bearer ${openAiKey}`) return refusal(401, "Incorrect API key provided");
    requests.push({ path, body });
    return provider(body);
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
    (json) => answer(request.method, request.url, request.headers.authorization, json),
    () => refusal(400, "The request is not JSON"),
  );
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
});
server.listen(port);

// As the container's first process, Node does not stop on SIGTERM by itself.
process.on("SIGTERM", () => process.exit(0));
