import { notifyError } from "@/components/notifications"

/**
 * Calls the API and returns its JSON answer, or `undefined` for an empty 2xx
 * body. Every failure shows legacy's error notification and is thrown with the
 * same message, for TanStack Query to report: a non-2xx answer, no answer at
 * all, and a 2xx body that is not JSON.
 */
export async function fetchApi<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch {
    // Without an answer legacy names the URL as written.
    return fail(`Http failure response for ${path}: 0 Unknown Error`)
  }
  if (!response.ok) {
    // HTTP/2 answers carry no reason phrase; legacy reads them as "OK".
    return fail(
      `Http failure response for ${response.url}: ${response.status} ${response.statusText || "OK"}`
    )
  }
  const body = await response.text()
  if (!body) return undefined as T
  try {
    return JSON.parse(body) as T
  } catch {
    return fail(`Http failure during parsing for ${response.url}`)
  }
}

function fail(failure: string): never {
  const message = `An error occurred. ${failure}`
  notifyError(message)
  throw new Error(message)
}
