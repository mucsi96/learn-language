import { describe, expect, it } from "vitest"
import { sentenceParts, type SentencePart } from "./gaps"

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
