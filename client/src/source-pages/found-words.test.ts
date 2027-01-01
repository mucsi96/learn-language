import { describe, expect, it } from "vitest"
import type { FoundSentence, Piece } from "./api"
import {
  cardIdOf,
  germanOf,
  newWords,
  pageOf,
  statusOf,
  textsIn,
  wordsFor,
  type FoundWithCard,
} from "./found-words"

const piece = (text: string, place: Partial<Piece> = {}): Piece => ({
  text,
  x: 100,
  y: 100,
  width: 50,
  size: 10,
  angle: 0,
  ...place,
})

const around = { left: 80, top: 80, right: 200, bottom: 120 }

/** The word, whose card would have the identifier `cardId`; it is not translated when that is `null`. */
const foundWord = (word: string, cardId: string | null): FoundWithCard => ({
  type: "VOCABULARY",
  word,
  forms: [],
  examples: [],
  extractionModel: "gpt-5.6-sol",
  translation:
    cardId === null
      ? null
      : {
          cardId,
          cardIdPrefix: "",
          word: "",
          examples: [],
          model: "gpt-5.6-sol",
        },
  page: 9,
  card: null,
  resemblesCard: false,
  isRemoved: false,
})

/** The sentence, whose card would have the identifier `cardId`. */
const foundSentence = (
  sentence: string,
  cardId: string,
  type: FoundSentence["type"] = "SPEECH"
): FoundWithCard => ({
  type,
  sentence,
  cardId,
  extractionModel: "gpt-5.6-sol",
  page: 1,
  card: null,
  resemblesCard: false,
  isRemoved: false,
})

const found = (...words: string[]) => words.map((word) => foundWord(word, null))

const textsFor = (...args: Parameters<typeof wordsFor>) =>
  wordsFor(...args).map(germanOf)

describe("wordsFor", () => {
  it.each([
    ["aber", ["aber"]],
    ["ABER", ["aber"]],
    ["Angebot, -e", ["das Angebot"]],
    ["Angebot (Pl.)", ["das Angebot"]],
    ["Angebot/Offerte", ["das Angebot"]],
    ["Angebot-", ["das Angebot"]],
    ["fahren", ["fahren", "abfahren"]],
    ["-e", []],
    ["(das)", []],
    ["aber nein", []],
  ])("%s stands for %j", (text, expected) => {
    const words = found("aber", "das Angebot", "fahren", "abfahren")

    expect(textsFor(piece(text), [{ areas: [around], words }])).toEqual(
      expected
    )
  })

  it.each([
    ["Guten Tag!", ["Guten Tag!"]],
    ["Guten Tag, Frau Berg.", ["Guten Tag!", "Guten Tag, Frau Berg."]],
    ["Wir fahren am Montag", ["Wir fahren am Montag nach Bern."]],
    ["nach Bern.", ["Wir fahren am Montag nach Bern."]],
    ["Guten Tag! Wie geht es Ihnen?", []],
  ])("%s stands for the sentences %j", (text, expected) => {
    const words = [
      foundSentence("Guten Tag!", "a"),
      foundSentence("Guten Tag, Frau Berg.", "b"),
      foundSentence("Wir fahren am Montag nach Bern.", "c"),
    ]

    expect(textsFor(piece(text), [{ areas: [around], words }])).toEqual(
      expected
    )
  })

  it.each([
    ["Ich ___ müde.", []],
    ["Ich ...... müde.", []],
    ["______", []],
    ["......", []],
    ["Wir", ["Wir [gehen] ins Kino."]],
    ["ins Kino.", ["Wir [gehen] ins Kino."]],
    ["müde.", ["Ich [bin] müde."]],
    ["Wir gehen ins Kino.", []],
  ])("%s stands for the sentences with gaps %j", (text, expected) => {
    const words = [
      foundSentence("Ich [bin] müde.", "a", "GRAMMAR"),
      foundSentence("Wir [gehen] ins Kino.", "b", "GRAMMAR"),
    ]

    expect(textsFor(piece(text), [{ areas: [around], words }])).toEqual(
      expected
    )
  })

  it("lists a sentence once that was found in other case", () => {
    const words = [
      foundSentence("Hören Sie.", "a"),
      foundSentence("HÖREN SIE.", "a"),
      foundSentence("Hören Sie. Gut.", "b"),
    ]

    expect(textsFor(piece("Hören Sie."), [{ areas: [around], words }])).toEqual(
      ["Hören Sie.", "Hören Sie. Gut."]
    )
  })

  it("names a word once that was found in several areas", () => {
    const confirmed = [
      { areas: [around], words: found("fahren") },
      { areas: [around], words: found("fahren", "abfahren") },
    ]

    expect(textsFor(piece("fahren"), confirmed)).toEqual(["fahren", "abfahren"])
  })

  it.each([
    ["the same identifier", ["die Fahrt", "a"], ["Fahrt", "a"], ["die Fahrt"]],
    ["another meaning", ["Fahrt", "a"], ["Fahrt", "b"], ["Fahrt", "Fahrt"]],
    ["one translation", ["Fahrt", "a"], ["Fahrt", null], ["Fahrt"]],
    ["no translation", ["Fahrt", null], ["Fahrt", null], ["Fahrt"]],
    ["other words", ["Fahrt", null], ["Abfahrt", null], ["Fahrt", "Abfahrt"]],
  ] as const)("lists two words with %s", (_, first, second, expected) => {
    const words = [first, second].map(([word, cardId]) =>
      foundWord(word, cardId)
    )

    expect(textsFor(piece("Fahrt"), [{ areas: [around], words }])).toEqual(
      expected
    )
  })

  it.each([
    ["before", ["a", null], ["a"]],
    ["after", [null, "a"], ["a"]],
    ["between", ["a", null, "b"], ["a", "b"]],
  ])(
    "leaves out a failed word that was translated %s",
    (_, cardIds, expected) => {
      const confirmed = cardIds.map((cardId) => ({
        areas: [around],
        words: [foundWord("Fahrt", cardId)],
      }))

      const words = wordsFor(piece("Fahrt"), confirmed)

      expect(words.map(cardIdOf)).toEqual(expected)
    }
  )

  it("leaves out a removed word, but not its other meaning", () => {
    const removed = { ...foundWord("Fahrt", "a"), isRemoved: true }
    const words = [removed, foundWord("Fahrt", "b"), foundWord("Abfahrt", "c")]

    const listed = wordsFor(piece("Fahrt"), [{ areas: [around], words }])

    expect(listed.map(cardIdOf)).toEqual(["b", "c"])
  })

  it("does not bring back a failed word whose translation was removed", () => {
    const removed = { ...foundWord("Fahrt", "a"), isRemoved: true }
    const confirmed = [
      { areas: [around], words: found("Fahrt") },
      { areas: [around], words: [removed] },
    ]

    expect(textsFor(piece("Fahrt"), confirmed)).toEqual([])
  })

  it("keeps a failed word beside the translation of another word", () => {
    const words = [foundWord("Fahrt", null), foundWord("Abfahrt", "a")]

    expect(textsFor(piece("Fahrt"), [{ areas: [around], words }])).toEqual([
      "Fahrt",
      "Abfahrt",
    ])
  })

  it("leaves out words of other areas and those still being found", () => {
    const elsewhere = { left: 300, top: 80, right: 400, bottom: 120 }
    const confirmed = [
      { areas: [elsewhere], words: found("aber") },
      { areas: [around], words: null },
    ]

    expect(textsFor(piece("aber"), confirmed)).toEqual([])
  })

  // The corner is 9.5 points from the start of the baseline.
  it.each([
    [0, { left: 99, top: 90, right: 101, bottom: 91 }],
    [90, { left: 109, top: 99, right: 110, bottom: 101 }],
    [180, { left: 99, top: 109, right: 101, bottom: 110 }],
    [-90, { left: 90, top: 99, right: 91, bottom: 101 }],
  ])("finds the corner of a text turned by %i degrees", (angle, corner) => {
    const confirmed = [{ areas: [corner], words: found("aber") }]

    expect(textsFor(piece("aber", { angle }), confirmed)).toEqual(["aber"])
  })
})

describe("statusOf", () => {
  const withCard = {
    ...foundWord("abfahren", "a"),
    card: { id: "a", sourceId: "goethe-a1" },
  }
  const withoutCard = foundWord("fahren", "b")
  const resembling = { ...foundWord("ankommen", "c"), resemblesCard: true }
  const untranslated = foundWord("losfahren", null)
  const sentence = foundSentence("Guten Tag!", "d")
  const sentenceWithCard = {
    ...foundSentence("Hören Sie.", "e"),
    card: { id: "e", sourceId: "speech-a1" },
  }

  it.each([
    ["a word with a card", [withCard], "card"],
    ["a word without a card", [withoutCard], "new"],
    ["a word that resembles a card", [resembling], "duplicate"],
    ["a word that was not translated", [untranslated], "failed"],
    ["a sentence with a card", [sentenceWithCard], "card"],
    ["a sentence without a card", [sentence], "new"],
    ["two sentences, one with a card", [sentenceWithCard, sentence], "new"],
    ["words that all have a card", [withCard, withCard], "card"],
    ["words of which one has no card", [withCard, withoutCard], "new"],
    ["a card and a failed word", [withCard, untranslated], "failed"],
    ["a new and a failed word", [withoutCard, untranslated], "failed"],
    ["a card and a possible duplicate", [withCard, resembling], "duplicate"],
    [
      "a new word and a possible duplicate",
      [withoutCard, resembling],
      "duplicate",
    ],
    [
      "a possible duplicate and a failed word",
      [resembling, untranslated],
      "failed",
    ],
  ] as const)("tells the status of %s", (_, words, expected) => {
    expect(statusOf([...words])).toBe(expected)
  })
})

describe("newWords", () => {
  it("counts the words of all areas in the order they were confirmed", () => {
    const confirmed = [
      { words: [foundWord("aber", "a"), foundWord("abfahren", "b")] },
      { words: null },
      { words: [foundWord("ankommen", "c")] },
    ]

    expect(newWords(confirmed).map(germanOf)).toEqual([
      "aber",
      "abfahren",
      "ankommen",
    ])
  })

  it("leaves out words with a card, those without a translation and removed ones", () => {
    const aber = {
      ...foundWord("aber", "a"),
      card: { id: "a", sourceId: "goethe-a1" },
    }
    const words = [
      aber,
      foundWord("und", null),
      { ...foundWord("ankommen", "c"), isRemoved: true },
      foundWord("abfahren", "b"),
    ]

    expect(newWords([{ words }]).map(germanOf)).toEqual(["abfahren"])
  })

  it("counts sentences without a card, each once", () => {
    const withCard = {
      ...foundSentence("Guten Tag!", "a"),
      card: { id: "a", sourceId: "dialoge" },
    }
    const confirmed = [
      { words: [withCard, foundSentence("Hören Sie.", "b")] },
      {
        words: [
          { ...foundSentence("HÖREN SIE.", "b"), page: 2 },
          foundSentence("Hören Sie", "c"),
        ],
      },
    ]

    expect(newWords(confirmed)).toMatchObject([
      { sentence: "Hören Sie.", page: 1 },
      { sentence: "Hören Sie", page: 1 },
    ])
  })

  it("takes the word found first of those that give the same card", () => {
    const first = { ...foundWord("die Fahrt", "a"), examples: ["Gute Fahrt!"] }
    const later = { ...foundWord("Fahrt", "a"), page: 10 }
    const otherMeaning = foundWord("die Fahrt", "b")

    const words = newWords([
      { words: [first] },
      { words: [later, otherMeaning] },
    ])

    expect(words).toMatchObject([
      { word: "die Fahrt", examples: ["Gute Fahrt!"], page: 9 },
      { translation: { cardId: "b" } },
    ])
  })
})

describe("textsIn", () => {
  it("gives the texts that belong to the area, whatever they say", () => {
    const pieces = [
      piece("hören"),
      piece("-e"),
      piece("das Lied", { x: 300 }),
      // Only its baseline is in the area.
      piece("Titel", { y: 82 }),
    ]

    expect(textsIn(around, pieces)).toEqual(["hören", "-e"])
  })
})

describe("pageOf", () => {
  const on = (page: number, ...texts: string[]) => ({ page, texts })

  it.each([
    [
      "the area with the word",
      "das Lied",
      [on(1, "hören"), on(2, "Lied, -er")],
      2,
    ],
    [
      "the first of several with it",
      "hören",
      [on(4), on(3, "hören"), on(2, "hören")],
      3,
    ],
    [
      "the first area when none has it",
      "heißen",
      [on(2, "das Lied"), on(1, "Er hieß Jan.")],
      2,
    ],
    [
      "the first area when others have only hints",
      "die Farbe",
      [on(1), on(2, "-e")],
      1,
    ],
  ])("is that of %s", (_, word, areas, expected) => {
    expect(pageOf(word, areas)).toBe(expected)
  })
})
