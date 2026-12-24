import { describe, expect, it } from "vitest"
import { ApiError } from "./api"
import { retryDelay, shouldRetry } from "./rate-limit"

const now = Date.parse("2026-03-10T12:00:00Z")
const tooFrequent = new ApiError(429, "Too Many Requests", null)

describe("shouldRetry", () => {
  it.each([0, 1, 2, 3, 4, 5])(
    "retries a rate-limited request after %i failed retries",
    (failureCount) => {
      expect(shouldRetry(failureCount, tooFrequent)).toBe(true)
    }
  )

  it("stops after 6 retries", () => {
    expect(shouldRetry(6, tooFrequent)).toBe(false)
  })

  it.each([
    ["a server error", new ApiError(503, "Service unavailable", "1")],
    ["a missing resource", new ApiError(404, "Not Found", null)],
    ["a network failure", new TypeError("Failed to fetch")],
  ])("does not retry %s", (_, error) => {
    expect(shouldRetry(0, error)).toBe(false)
  })
})

describe("retryDelay", () => {
  it.each([
    ["delta seconds", "1", 1_000],
    ["zero seconds", "0", 0],
    ["seconds above the cap", "120", 30_000],
    ["a future date", "Tue, 10 Mar 2026 12:00:05 GMT", 5_000],
    ["a date beyond the cap", "Tue, 10 Mar 2026 12:05:00 GMT", 30_000],
    ["a past date", "Tue, 10 Mar 2026 11:59:00 GMT", 0],
  ])("waits as the service asks with %s", (_, retryAfter, expected) => {
    expect(retryDelay(0, retryAfter, now, 0.5)).toBe(expected)
  })

  it.each([
    [0, 1_000],
    [1, 2_000],
    [2, 4_000],
    [3, 8_000],
    [4, 16_000],
    [5, 30_000],
  ])(
    "backs off between half and all of the step for retry %i",
    (attempt, step) => {
      expect(retryDelay(attempt, null, now, 0)).toBe(step / 2)
      expect(retryDelay(attempt, null, now, 1)).toBe(step)
      expect(retryDelay(attempt, null, now, 0.5)).toBe(step * 0.75)
    }
  )

  it.each(["", "soon", "later today"])(
    "backs off when the requested wait %j is unusable",
    (retryAfter) => {
      expect(retryDelay(1, retryAfter, now, 1)).toBe(2_000)
    }
  )

  it("keeps the longest step after the last one", () => {
    expect(retryDelay(9, null, now, 1)).toBe(30_000)
  })
})
