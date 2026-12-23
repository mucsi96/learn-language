import { describe, expect, it } from "vitest"
import { apiOutcome, type Answer } from "./api"

const url = "http://localhost:8170/api/sources"

function answer(overrides: Partial<Answer>): Answer {
  return { url, status: 200, statusText: "OK", body: "", ...overrides }
}

describe("apiOutcome", () => {
  it.each([
    {
      name: "a non-2xx answer names the absolute URL, status and reason phrase",
      answer: answer({ status: 503, statusText: "Service Unavailable" }),
      failure: `Http failure response for ${url}: 503 Service Unavailable`,
    },
    {
      name: "a non-2xx answer without a reason phrase (HTTP/2) reads OK",
      answer: answer({ status: 503, statusText: "" }),
      failure: `Http failure response for ${url}: 503 OK`,
    },
    {
      name: "a request with no answer names the path as written",
      answer: undefined,
      failure: "Http failure response for /api/sources: 0 Unknown Error",
    },
    {
      name: "a 2xx answer whose body breaks off is a request with no answer",
      answer: answer({ body: null }),
      failure: "Http failure response for /api/sources: 0 Unknown Error",
    },
    {
      name: "a 2xx answer whose body is not JSON names the absolute URL",
      answer: answer({ body: "<html>" }),
      failure: `Http failure during parsing for ${url}`,
    },
  ])("$name", ({ answer, failure }) => {
    expect(apiOutcome("/api/sources", answer)).toEqual({ failure })
  })

  it.each([200, 204])("an empty %i body is no failure", (status) => {
    expect(apiOutcome("/api/sources", answer({ status, body: "" }))).toEqual({
      value: undefined,
    })
  })

  it("a 2xx JSON body is its parsed value", () => {
    expect(
      apiOutcome("/api/sources", answer({ body: '[{"id":"a"}]' }))
    ).toEqual({ value: [{ id: "a" }] })
  })
})
