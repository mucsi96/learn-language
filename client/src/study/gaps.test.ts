import { describe, expect, it } from "vitest"
import {
  gapPreview,
  gapWords,
  sentenceParts,
  withGap,
  withoutGap,
  type SentencePart,
} from "./gaps"

const text = (words: string): SentencePart => ({ text: words, gap: false })
const gap = (words: string): SentencePart => ({ text: words, gap: true })

describe("sentenceParts", () => {
  it.each<[string, string, SentencePart[]]>([
    ["no gaps", "Ich wohne in Berlin.", [text("Ich wohne in Berlin.")]],
    [
      "one gap",
      "Ich gehe [jeden] Tag in die Schule.",
      [text("Ich gehe "), gap("jeden"), text(" Tag in die Schule.")],
    ],
    [
      "several gaps",
      "Ich [habe] gestern Pizza [gegessen].",
      [
        text("Ich "),
        gap("habe"),
        text(" gestern Pizza "),
        gap("gegessen"),
        text("."),
      ],
    ],
    [
      "a gap of several words",
      "[Ich bin] müde.",
      [gap("Ich bin"), text(" müde.")],
    ],
    ["adjacent gaps", "[a][b]", [gap("a"), gap("b")]],
    ["a gap at the end", "Der [Park]", [text("Der "), gap("Park")]],
    ["empty brackets", "Ich [] gehe.", [text("Ich [] gehe.")]],
    [
      "brackets holding a space",
      "Ich [ ] gehe.",
      [text("Ich "), gap(" "), text(" gehe.")],
    ],
    ["an unmatched opening bracket", "Ich [gehe.", [text("Ich [gehe.")]],
    ["an unmatched closing bracket", "Ich gehe].", [text("Ich gehe].")]],
    [
      "nested brackets",
      "Ich [[gehe]] heim.",
      [text("Ich ["), gap("gehe"), text("] heim.")],
    ],
    ["an empty sentence", "", []],
  ])("splits %s", (_, sentence, parts) => {
    expect(sentenceParts(sentence)).toEqual(parts)
  })
})

describe("gapPreview", () => {
  it.each<[string, string, string]>([
    ["no gaps", "Ich wohne in Berlin.", "Ich wohne in Berlin."],
    ["one gap", "Der Hund [läuft] schnell.", "Der Hund _____ schnell."],
    [
      "several gaps, one of several words",
      "Der [Hund] läuft [sehr schnell].",
      "Der ____ läuft ____________.",
    ],
    ["empty brackets", "Der Hund [] schnell.", "Der Hund [] schnell."],
    ["an unmatched bracket", "Ich [gehe.", "Ich [gehe."],
    ["a character outside the basic plane", "Ich [😀] lache.", "Ich _ lache."],
    ["an empty sentence", "", ""],
  ])("shows %s", (_, sentence, preview) => {
    expect(gapPreview(sentence)).toBe(preview)
  })
})

describe("gapWords", () => {
  it.each<[string, string, string[]]>([
    ["no gaps", "Ich wohne in Berlin.", []],
    ["one gap", "Wir [gehen] ins Kino.", ["gehen"]],
    [
      "several gaps in order",
      "Ich [habe] gestern Pizza [gegessen].",
      ["habe", "gegessen"],
    ],
    [
      "a gap of several words",
      "Der [Hund] läuft [sehr schnell].",
      ["Hund", "sehr schnell"],
    ],
    ["empty brackets", "Der Hund [] schnell.", []],
    ["an unmatched bracket", "Ich [gehe.", []],
    ["an empty sentence", "", []],
  ])("lists %s", (_, sentence, words) => {
    expect(gapWords(sentence)).toEqual(words)
  })
})

describe("withoutGap", () => {
  it.each<[string, string, number, string]>([
    ["the only gap", "Wir [gehen] ins Kino.", 0, "Wir gehen ins Kino."],
    [
      "the last of several gaps",
      "Ich [habe] gestern Pizza [gegessen].",
      1,
      "Ich [habe] gestern Pizza gegessen.",
    ],
    [
      "the first of several gaps",
      "Ich [habe] gestern Pizza [gegessen].",
      0,
      "Ich habe gestern Pizza [gegessen].",
    ],
    ["one of adjacent gaps", "[a][b]", 1, "[a]b"],
    [
      "a gap next to empty and unmatched brackets",
      "[] Ich [gehe] [heim.",
      0,
      "[] Ich gehe [heim.",
    ],
    [
      "a gap inside a stray bracket",
      "Ich [[gehe]] heim.",
      0,
      "Ich [gehe] heim.",
    ],
    [
      "a gap that does not exist",
      "Wir [gehen] ins Kino.",
      1,
      "Wir [gehen] ins Kino.",
    ],
  ])("removes %s", (_, sentence, index, result) => {
    expect(withoutGap(sentence, index)).toBe(result)
  })
})

describe("withGap", () => {
  const sentence = "Sie trinkt Kaffee."
  /** The selection of the first `words` in `sentence`, as [start, end). */
  const selection = (sentence: string, words: string): [number, number] => {
    const start = sentence.indexOf(words)
    return [start, start + words.length]
  }

  it.each<[string, string, string, string]>([
    ["a word", sentence, "trinkt", "Sie [trinkt] Kaffee."],
    ["several words", sentence, "trinkt Kaffee", "Sie [trinkt Kaffee]."],
    ["the start", sentence, "Sie", "[Sie] trinkt Kaffee."],
    ["the end", sentence, "Kaffee.", "Sie trinkt [Kaffee.]"],
    [
      "spaces at the edges, outside",
      sentence,
      " trinkt ",
      "Sie [trinkt] Kaffee.",
    ],
    ["part of a word", sentence, "rink", "Sie t[rink]t Kaffee."],
    [
      "a word next to a gap",
      "Wir [gehen] ins Kino.",
      "ins",
      "Wir [gehen] [ins] Kino.",
    ],
    [
      "only spaces, unchanged",
      "Wir gehen ins  Kino.",
      "  ",
      "Wir gehen ins  Kino.",
    ],
    [
      "a gap's brackets, unchanged",
      "Wir [gehen] ins Kino.",
      "[gehen] ins",
      "Wir [gehen] ins Kino.",
    ],
    [
      "one bracket, unchanged",
      "Wir [gehen] ins Kino.",
      "gehen]",
      "Wir [gehen] ins Kino.",
    ],
  ])("brackets %s", (_, sentence, words, result) => {
    expect(withGap(sentence, ...selection(sentence, words))).toBe(result)
  })

  it("leaves the sentence unchanged without a selection", () => {
    expect(withGap(sentence, 3, 3)).toBe(sentence)
  })
})
