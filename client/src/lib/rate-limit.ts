import { ApiError } from "./api"

const maxRetries = 6
const maxWaitMs = 30_000
/** The backoff before each retry when the service does not say how long to wait. */
const backoffSeconds = [1, 2, 4, 8, 16, 30]

/**
 * Whether to retry after `failureCount` earlier retries: only a request
 * turned away as too frequent, at most 6 times.
 */
export function shouldRetry(failureCount: number, error: Error): boolean {
  return (
    error instanceof ApiError &&
    error.status === 429 &&
    failureCount < maxRetries
  )
}

/**
 * Milliseconds to wait before retry number `attempt` (from 0). The service's
 * `Retry-After`, as seconds or a date, is followed up to 30 seconds, and a
 * past date means at once. Without it, a random wait between half and all of
 * the backoff step keeps clients from retrying in step.
 */
export function retryDelay(
  attempt: number,
  retryAfter: string | null,
  now: number,
  random: number
): number {
  const requested = requestedWaitMs(retryAfter, now)
  if (requested !== undefined) {
    return Math.min(Math.max(requested, 0), maxWaitMs)
  }
  const step =
    backoffSeconds[Math.min(attempt, backoffSeconds.length - 1)] * 1000
  return step * (0.5 + random * 0.5)
}

function requestedWaitMs(
  retryAfter: string | null,
  now: number
): number | undefined {
  const value = retryAfter?.trim()
  if (!value) {
    return undefined
  }
  if (/^\d+$/.test(value)) {
    return Number(value) * 1000
  }
  const date = Date.parse(value)
  return Number.isNaN(date) ? undefined : date - now
}
