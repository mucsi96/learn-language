import { notifyError } from "@/components/notifications"

/** What the server answered to a request. */
export type Answer<Body = string> = {
  /** The absolute final URL of the request. */
  url: string
  status: number
  /** The reason phrase; empty over HTTP/2. */
  statusText: string
  /**
   * The body of a 2xx answer, or `null` when it broke off mid-stream.
   * Other answers' bodies are not read.
   */
  body: Body | null
}

/** A request's result: its JSON value, or legacy's failure message. */
export type Outcome = { value: unknown } | { failure: string }

/**
 * Turns an answer (`undefined`: no answer at all) into the request's outcome,
 * with the texts of legacy's `HttpErrorResponse`.
 */
export function apiOutcome(path: string, answer: Answer | undefined): Outcome {
  const failure = transportFailure(path, answer)
  if (failure !== undefined) return { failure }
  const { url, body } = answer as Answer
  // Legacy reads an empty body of any 2xx status as no value.
  if (!body) return { value: undefined }
  try {
    return { value: JSON.parse(body) }
  } catch {
    return { failure: `Http failure during parsing for ${url}` }
  }
}

/** Legacy's message when the request got no complete 2xx answer, else `undefined`. */
function transportFailure(
  path: string,
  answer: Answer<unknown> | undefined
): string | undefined {
  // A body cut off mid-stream is a network error for legacy's XHR too: status
  // 0 and no response URL, so it names the URL as written.
  if (answer === undefined || (isSuccess(answer) && answer.body === null)) {
    return `Http failure response for ${path}: 0 Unknown Error`
  }
  if (!isSuccess(answer)) {
    // HTTP/2 answers carry no reason phrase; legacy reads them as "OK".
    return `Http failure response for ${answer.url}: ${answer.status} ${answer.statusText || "OK"}`
  }
  return undefined
}

function isSuccess({ status }: Answer<unknown>): boolean {
  return status >= 200 && status < 300
}

/** Shows legacy's error notification and throws the same message for TanStack Query. */
function fail(failure: string): never {
  const message = `An error occurred. ${failure}`
  notifyError(message)
  throw new Error(message)
}

/**
 * Calls the API and returns its JSON answer, or `undefined` for an empty 2xx
 * body. Every failure shows legacy's error notification and is thrown with the
 * same message, for TanStack Query to report: a non-2xx answer, no answer at
 * all, a 2xx body that breaks off, and a 2xx body that is not JSON.
 */
export async function fetchApi<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const outcome = apiOutcome(
    path,
    await receive(path, init, (response) => response.text())
  )
  if ("failure" in outcome) fail(outcome.failure)
  return outcome.value as T
}

/**
 * Fetches a file the API serves (an image, audio) and returns an object URL
 * for it, as legacy's `fetchAsset` does. Fails as `fetchApi` does.
 */
export async function fetchAssetUrl(path: string): Promise<string> {
  const answer = await receive(path, undefined, (response) => response.blob())
  const failure = transportFailure(path, answer)
  if (failure !== undefined) fail(failure)
  return URL.createObjectURL((answer as Answer<Blob>).body as Blob)
}

/** Every request carries the browser's time zone, as legacy's interceptor adds it. */
function withTimezone(init?: RequestInit): RequestInit {
  const headers = new Headers(init?.headers)
  headers.set("X-Timezone", Intl.DateTimeFormat().resolvedOptions().timeZone)
  return { ...init, headers }
}

async function receive<Body>(
  path: string,
  init: RequestInit | undefined,
  read: (response: Response) => Promise<Body>
): Promise<Answer<Body> | undefined> {
  let response: Response
  try {
    response = await fetch(path, withTimezone(init))
  } catch {
    return undefined
  }
  const { url, status, statusText, ok } = response
  const body = ok ? await read(response).catch(() => null) : null
  return { url, status, statusText, body }
}
