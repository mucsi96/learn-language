// Stands in for the story storage in the test pod: a container of Azure Blob
// Storage, which answers the two requests the server makes in the shape of the
// real ones, a list of files and one file. The tests say which files there are and
// how the storage behaves (POST /control), and read which files it has (GET /files)
// and what was asked (GET /requests). POST /hold and POST /release decide when it
// answers.
import { createServer } from "node:http";

const port = 8155;
const container = "/learn-language";

/**
 * Every file's text by its name, in the order they are listed.
 * @type {Map<string, string>}
 */
let files;
/** How many files a part of the list has at most. */
let pageSize;
/** Whether every request is refused. */
let refusing;
/** @type {{ method: string, url: string }[]} */
let requests;
/**
 * Set while answers are held back.
 * @type {PromiseWithResolvers<void> | undefined}
 */
let held;

/** Lets the answers held back go. */
function release() {
  held?.resolve();
  held = undefined;
}

/** Forgets every file and request, and behaves well again. */
function reset() {
  files = new Map();
  pageSize = 5000;
  refusing = false;
  requests = [];
  release();
}

reset();

const json = (body) => ({ status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

const escapeXml = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** A refusal as Azure words it: what is wrong, and then which request it was. */
const refusal = (status, code, message) => ({
  status,
  headers: { "content-type": "application/xml", "x-ms-error-code": code },
  body: `<?xml version="1.0" encoding="utf-8"?><Error><Code>${code}</Code><Message>${message}
RequestId:00000000-0000-0000-0000-000000000000
Time:2026-01-01T00:00:00.0000000Z</Message></Error>`,
});

/** The part of the list of files below `prefix` that begins at `marker`, which names the next part as the one before said. */
function list(prefix, marker) {
  const names = [...files.keys()].filter((name) => name.startsWith(prefix));
  const start = Number(marker ?? 0);
  const end = start + pageSize;
  const blobs = names
    .slice(start, end)
    .map((name) => `<Blob><Name>${escapeXml(name)}</Name><Properties><BlobType>BlockBlob</BlobType></Properties></Blob>`);
  return {
    status: 200,
    headers: { "content-type": "application/xml" },
    body:
      `<?xml version="1.0" encoding="utf-8"?><EnumerationResults ContainerName="learn-language">` +
      `<Prefix>${escapeXml(prefix)}</Prefix><Blobs>${blobs.join("")}</Blobs>` +
      `<NextMarker>${end < names.length ? end : ""}</NextMarker></EnumerationResults>`,
  };
}

/** The file `name`, or the `range` of it that is asked for, such as "bytes=0-99". */
function download(name, range) {
  const text = files.get(name);
  if (text === undefined) return refusal(404, "BlobNotFound", "The specified blob does not exist.");
  const content = Buffer.from(text);
  const headers = { "content-type": "application/octet-stream", "x-ms-blob-type": "BlockBlob" };
  const [, first, last] = range?.match(/^bytes=(\d+)-(\d*)$/) ?? [];
  if (first === undefined) return { status: 200, headers, body: content };
  const start = Number(first);
  if (start >= content.length) {
    return refusal(416, "InvalidRange", "The range specified is invalid for the current size of the resource.");
  }
  const end = Math.min(last ? Number(last) : Infinity, content.length - 1);
  return {
    status: 206,
    headers: { ...headers, "content-range": `bytes ${start}-${end}/${content.length}` },
    body: content.subarray(start, end + 1),
  };
}

/** What the storage answers. It is only read, so anything but GET is refused. */
function storageAnswer({ method, headers }, { pathname, searchParams }) {
  if (refusing) {
    return refusal(403, "AuthorizationFailure", "This request is not authorized to perform this operation.");
  }
  if (method !== "GET") return refusal(405, "UnsupportedHttpVerb", "The resource doesn't support specified Http Verb.");
  if (pathname === container && searchParams.get("comp") === "list") {
    return list(searchParams.get("prefix") ?? "", searchParams.get("marker"));
  }
  return download(decodeURIComponent(pathname.slice(container.length + 1)), headers["x-ms-range"] ?? headers.range);
}

/** Changes what `settings` name; the rest stays as it is. */
function control(settings) {
  for (const { name, text } of settings.files ?? []) files.set(name, text);
  for (const folder of settings.removed ?? []) {
    for (const name of [...files.keys()].filter((name) => name.startsWith(folder))) files.delete(name);
  }
  pageSize = settings.pageSize ?? pageSize;
  refusing = settings.refusing ?? refusing;
}

async function answer(request) {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === container || url.pathname.startsWith(`${container}/`)) {
    requests.push({ method: request.method, url: request.url });
    await held?.promise;
    return storageAnswer(request, url);
  }
  switch (`${request.method} ${url.pathname}`) {
    case "GET /health":
      return json({});
    case "GET /files":
      return json([...files].map(([name, text]) => ({ name, text })));
    case "GET /requests":
      return json(requests);
    case "POST /reset":
      reset();
      return json({});
    case "POST /control":
      control(JSON.parse(Buffer.concat(await request.toArray()).toString()));
      return json({});
    case "POST /hold":
      held ??= Promise.withResolvers();
      return json({});
    case "POST /release":
      release();
      return json({});
    default:
      return { status: 404, headers: {}, body: "" };
  }
}

const server = createServer(async (request, response) => {
  const { status, headers, body } = await answer(request);
  response.writeHead(status, headers).end(body);
});
server.listen(port);

// As the container's first process, Node does not stop on SIGTERM by itself.
process.on("SIGTERM", () => process.exit(0));
