/** A request the service answered with a status other than 2xx. */
export class ApiError extends Error {
  readonly status: number
  /** The raw `Retry-After` header: how long the service asks to wait. */
  readonly retryAfter: string | null

  constructor(status: number, reason: string, retryAfter: string | null) {
    super(reason)
    this.name = "ApiError"
    this.status = status
    this.retryAfter = retryAfter
  }
}

/**
 * Calls the API and returns its JSON answer, or `undefined` for 204 No
 * Content. Any status other than 2xx is thrown as an `ApiError`, for TanStack
 * Query to report.
 */
export async function fetchApi<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await request(path, init)
  return response.status === 204 ? (undefined as T) : response.json()
}

/**
 * Asks the API for something that may not exist: its JSON answer, or `null`
 * for 404 Not Found. Otherwise it fails as `fetchApi` does.
 */
export async function fetchFound<T>(path: string): Promise<T | null> {
  try {
    return await fetchApi<T>(path)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/**
 * Calls the API and returns the file it answers, or `undefined` for 204 No
 * Content. It fails as `fetchApi` does.
 */
export async function fetchFile(
  path: string,
  init?: RequestInit
): Promise<Blob | undefined> {
  const response = await request(path, init)
  return response.status === 204 ? undefined : response.blob()
}

/**
 * Calls the API and yields the JSON events of the stream it answers, each as
 * soon as it arrives. It fails as `fetchApi` does.
 */
export async function* fetchEvents<T>(
  path: string,
  init?: RequestInit
): AsyncGenerator<T, void> {
  const { body } = await request(path, init)
  if (!body) return
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  try {
    let unread = ""
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return
      const lines = (unread + value).split("\n")
      // The last line may still go on in the next chunk.
      unread = lines.pop() ?? ""
      for (const line of lines) {
        // The server writes an event's JSON on one line. The other lines only
        // separate events or keep the connection alive.
        if (line.startsWith("data:")) yield JSON.parse(line.slice(5)) as T
      }
    }
  } finally {
    // Closes the connection when the caller stops reading early.
    await reader.cancel().catch(() => {})
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(path, init)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      await failureReason(response),
      response.headers.get("Retry-After")
    )
  }
  return response
}

/**
 * The server's own reason (the JSON body's `error` field), else the status
 * text, else the status code.
 */
async function failureReason(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => undefined)
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string" &&
    body.error.trim()
  ) {
    return body.error
  }
  return response.statusText || `Request failed with status ${response.status}`
}
