import { describe, expect, it } from "vitest"
import { checkWordList, readWordList } from "./word-list"

const invalid = (...problems: string[]) => ({ kind: "invalid", problems })

const sehen = { lemma: "sehen", count: 39, sentences: ["Ich sehe dich."] }

describe("checkWordList", () => {
  it.each(["", "sehen, denken", "{", "[{]"])(
    "reports %j as invalid JSON with the parser's description",
    (text) => {
      expect(checkWordList(text)).toEqual(
        invalid(expect.stringMatching(/^Invalid JSON: .+/))
      )
    }
  )

  it.each(['{"lemmas":["sehen"]}', '{"words":{}}', "null", "42", '"words"'])(
    "expects a list of words, not %s",
    (text) => {
      expect(checkWordList(text)).toEqual(
        invalid('Expected an object with a "words" array.')
      )
    }
  )

  it.each(["[]", '{"words":[]}'])("reports the empty list %s", (text) => {
    expect(checkWordList(text)).toEqual(invalid("The word list is empty."))
  })

  it.each([
    ["an array", [sehen]],
    ["an object", { schema_version: 1, words: [sehen] }],
  ])("takes the words of %s", (_, list) => {
    expect(checkWordList(JSON.stringify(list))).toEqual({
      kind: "valid",
      words: [sehen],
    })
  })

  it("keeps a word type and an article, and leaves out what it does not know", () => {
    const word = { ...sehen, word_type: "verb", article: "das", pos: "VERB" }
    expect(checkWordList(JSON.stringify([word]))).toEqual({
      kind: "valid",
      words: [{ ...sehen, wordType: "verb", article: "das" }],
    })
  })

  it.each([7, null, ["die"], { text: "die" }])(
    "ignores a word type and an article that are %j",
    (value) => {
      const word = { ...sehen, word_type: value, article: value }
      expect(checkWordList(JSON.stringify([word]))).toEqual({
        kind: "valid",
        words: [sehen],
      })
    }
  )

  it.each([
    ["a string", "denken"],
    ["null", null],
    ["an array", [sehen]],
  ])("expects an object, not %s", (_, word) => {
    expect(checkWordList(JSON.stringify([sehen, word]))).toEqual(
      invalid("Word 2: expected an object.")
    )
  })

  it.each([
    ["lemma", undefined, "a non-empty string"],
    ["lemma", "", "a non-empty string"],
    ["lemma", " \t", "a non-empty string"],
    ["lemma", 7, "a non-empty string"],
    ["count", undefined, "a number"],
    ["count", "39", "a number"],
    ["count", null, "a number"],
    ["sentences", undefined, "an array of strings"],
    ["sentences", "Ich sehe dich.", "an array of strings"],
    ["sentences", ["Ich sehe dich.", 1], "an array of strings"],
  ])("reports a %s that is %j", (field, value, expected) => {
    expect(
      checkWordList(JSON.stringify([{ ...sehen, [field]: value }]))
    ).toEqual(invalid(`Word 1: "${field}" must be ${expected}.`))
  })

  it("lists five problems without counting others", () => {
    expect(checkWordList('[1,{},"sehen"]')).toEqual(
      invalid(
        "Word 1: expected an object.",
        'Word 2: "lemma" must be a non-empty string.',
        'Word 2: "count" must be a number.',
        'Word 2: "sentences" must be an array of strings.',
        "Word 3: expected an object."
      )
    )
  })

  it("counts the problems after the fifth", () => {
    const check = checkWordList("[1,2,3,4,5,6,7]")
    expect(check).toEqual(
      invalid(
        ...[1, 2, 3, 4, 5].map((n) => `Word ${n}: expected an object.`),
        "… and 2 more problems."
      )
    )
  })
})

describe("readWordList", () => {
  it("reports a file that cannot be read", async () => {
    const folder = {
      text: () => Promise.reject(new Error("It could not be found.")),
    }
    expect(await readWordList(folder)).toEqual(
      invalid("Invalid JSON: It could not be found.")
    )
  })
})
