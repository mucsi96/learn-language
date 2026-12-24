import { describe, expect, it } from "vitest"
import { slugify } from "./slugify"

describe("slugify", () => {
  it.each([
    {
      name: "lower-cases words joined by -",
      input: "Test Source",
      slug: "test-source",
    },
    {
      name: "writes ß as ss and drops the umlauts' dots",
      input: "Straße der Wörter: Übungen A2",
      slug: "strasse-der-worter-ubungen-a2",
    },
    { name: "drops accents", input: "Café Crème", slug: "cafe-creme" },
    {
      name: "turns a run of other characters into one -",
      input: "Goethe -- A1 / (neu)!",
      slug: "goethe-a1-neu",
    },
    {
      name: "trims leading and trailing separators",
      input: "  ¡Hallo!  ",
      slug: "hallo",
    },
    {
      name: "cuts to 50 characters and drops a trailing -",
      input: "Goethe Zertifikat B1 Wortliste mit Beispielsätzen und Formen",
      slug: "goethe-zertifikat-b1-wortliste-mit-beispielsatzen",
    },
    {
      name: "keeps only 50 characters",
      input: "a".repeat(60),
      slug: "a".repeat(50),
    },
    { name: "is empty for symbols only", input: " ?! ", slug: "" },
  ])("$name", ({ input, slug }) => {
    expect(slugify(input)).toBe(slug)
  })
})
