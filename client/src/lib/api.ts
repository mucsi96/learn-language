import { notifyError } from "@/components/notifications"

/** What the server answered to a request. */
export type Answer = {
  /** The absolute final URL of the request. */
  url: string
  status: number
  /** The reason phrase; empty over HTTP/2. */
  statusText: string
  /**
   * The body of a 2xx answer as text, or `null` when it broke off mid-stream.
   * Other answers' bodies are not read.
   */
  body: string | null
}

/** A request's result: its JSON value, or legacy's failure message. */
export type Outcome = { value: unknown } | { failure: string }

/**
 * Turns an answer (`undefined`: no answer at all) into the request's outcome,
 * with the texts of legacy's `HttpErrorResponse`.
 */
export function apiOutcome(path: string, answer: Answer | undefined): Outcome {
  // A body cut off mid-stream is a network error for legacy's XHR too: status
  // 0 and no response URL, so it names the URL as written.
  if (answer === undefined || (isSuccess(answer) && answer.body === null)) {
    return { failure: `Http failure response for ${path}: 0 Unknown Error` }
  }
  if (!isSuccess(answer)) {
    // HTTP/2 answers carry no reason phrase; legacy reads them as "OK".
    return {
      failure: `Http failure response for ${answer.url}: ${answer.status} ${answer.statusText || "OK"}`,
    }
  }
  // Legacy reads an empty body of any 2xx status as no value.
  if (!answer.body) return { value: undefined }
  try {
    return { value: JSON.parse(answer.body) }
  } catch {
    return { failure: `Http failure during parsing for ${answer.url}` }
  }
}

function isSuccess({ status }: Answer): boolean {
  return status >= 200 && status < 300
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
  const outcome = apiOutcome(path, await receive(path, init))
  if ("failure" in outcome) {
    const message = `An error occurred. ${outcome.failure}`
    notifyError(message)
    throw new Error(message)
  }
  return outcome.value as T
}

/** Every request carries the browser's time zone, as legacy's interceptor adds it. */
function withTimezone(init?: RequestInit): RequestInit {
  const headers = new Headers(init?.headers)
  headers.set("X-Timezone", Intl.DateTimeFormat().resolvedOptions().timeZone)
  return { ...init, headers }
}

async function receive(
  path: string,
  init?: RequestInit
): Promise<Answer | undefined> {
  let response: Response
  try {
    response = await fetch(path, withTimezone(init))
  } catch {
    return undefined
  }
  const { url, status, statusText, ok } = response
  const body = ok ? await response.text().catch(() => null) : null
  return { url, status, statusText, body }
}
