import { describe, expect, it } from "vitest"
import { cardTypes, checkCards } from "./card-import"

const invalid = (...problems: string[]) => ({ kind: "invalid", problems })

describe("cardTypes", () => {
  it("describes simple cards with every field they take", () => {
    expect(cardTypes.SIMPLE).toEqual({
      label: "Simple",
      example: [
        {
          id: "Card id",
          frontText: "Question (Markdown)",
          backText: "Answer (Markdown)",
          topic: "Optional topic",
          category: "Optional category",
        },
      ],
    })
  })
})

describe("checkCards", () => {
  it.each(["", "   ", "\n\t "])("treats the blank text %j as empty", (text) => {
    expect(checkCards(text)).toEqual({ kind: "empty" })
  })

  it.each(["not valid json", "[{]", "{"])(
    "reports %j as invalid JSON with the parser's description",
    (text) => {
      const check = checkCards(text)
      expect(check.kind).toBe("invalid")
      expect(check.kind === "invalid" && check.problems).toHaveLength(1)
      expect(check.kind === "invalid" && check.problems[0]).toMatch(
        /^Invalid JSON: .+/
      )
    }
  )

  it.each(['{"frontText": "not an array"}', '"cards"', "42", "null", "true"])(
    "expects an array, not %s",
    (text) => {
      expect(checkCards(text)).toEqual(
        invalid("Expected a JSON array of cards.")
      )
    }
  )

  it("reports an empty array", () => {
    expect(checkCards(" [] ")).toEqual(invalid("The array contains no cards."))
  })

  it.each([
    ["a string", '"card-2"'],
    ["a number", "2"],
    ["an array", '["card-2"]'],
    ["null", "null"],
    ["a boolean", "false"],
  ])("reports an entry that is %s as not an object", (_, entry) => {
    expect(
      checkCards(`[{"id":"card-1","frontText":"Q","backText":"A"},${entry}]`)
    ).toEqual(invalid("Card 2: expected an object."))
  })

  it.each([
    ["missing", '{"frontText":"Q","backText":"A"}', "id"],
    ["empty", '{"id":"","frontText":"Q","backText":"A"}', "id"],
    ["a number", '{"id":7,"frontText":"Q","backText":"A"}', "id"],
    ["null", '{"id":"card-1","frontText":null,"backText":"A"}', "frontText"],
    [
      "only white space",
      '{"id":"card-1","frontText":"   ","backText":"A"}',
      "frontText",
    ],
    [
      "only line breaks",
      '{"id":"card-1","frontText":"Q","backText":"\\n\\t"}',
      "backText",
    ],
    [
      "an object",
      '{"id":"card-1","frontText":"Q","backText":{"text":"A"}}',
      "backText",
    ],
  ])("reports a required field that is %s", (_, entry, field) => {
    expect(checkCards(`[${entry}]`)).toEqual(
      invalid(`Card 1: "${field}" must be a non-empty string.`)
    )
  })

  it.each([
    ["a number", '"category":123', "category"],
    ["null", '"topic":null', "topic"],
    ["a boolean", '"topic":true', "topic"],
    ["an array", '"category":["Workloads"]', "category"],
  ])("reports an optional field that is %s", (_, field, name) => {
    expect(
      checkCards(`[{"id":"card-1","frontText":"Q","backText":"A",${field}}]`)
    ).toEqual(invalid(`Card 1: "${name}" must be a string.`))
  })

  it("lists the required fields in order, then the optional ones", () => {
    expect(checkCards('[{"category":1,"topic":null}]')).toEqual(
      invalid(
        'Card 1: "id" must be a non-empty string.',
        'Card 1: "frontText" must be a non-empty string.',
        'Card 1: "backText" must be a non-empty string.',
        'Card 1: "topic" must be a string.',
        'Card 1: "category" must be a string.'
      )
    )
  })

  it("lists every entry's problems in array order", () => {
    expect(
      checkCards(
        '[{"id":"card-1","frontText":"Question without an answer"},"card-2",{"id":"card-3","backText":"Answer without a question"}]'
      )
    ).toEqual(
      invalid(
        'Card 1: "backText" must be a non-empty string.',
        "Card 2: expected an object.",
        'Card 3: "frontText" must be a non-empty string.'
      )
    )
  })

  it("accepts simple cards and keeps their fields as given", () => {
    expect(
      checkCards(
        JSON.stringify([
          {
            id: "ckad-import-pod",
            frontText: "What is a **Pod**?",
            backText: "The smallest deployable unit.",
            topic: "Pods",
            category: "Workloads",
          },
          {
            id: "  ckad-trim-pod  ",
            frontText: "What is a Service?",
            backText: "\nA stable endpoint for a set of pods.\n",
            topic: "   ",
          },
        ])
      )
    ).toEqual({
      kind: "valid",
      cards: [
        {
          id: "ckad-import-pod",
          frontText: "What is a **Pod**?",
          backText: "The smallest deployable unit.",
          topic: "Pods",
          category: "Workloads",
        },
        {
          id: "  ckad-trim-pod  ",
          frontText: "What is a Service?",
          backText: "\nA stable endpoint for a set of pods.\n",
          topic: "   ",
        },
      ],
    })
  })

  it("rejects a field simple cards do not have", () => {
    expect(
      checkCards('[{"id":"card-1","frontText":"Q","backText":"A","hint":"H"}]')
    ).toEqual(invalid('Card 1: unexpected field "hint".'))
  })

  it("lists unknown fields in the entry's own order", () => {
    expect(
      checkCards(
        '[{"level":"easy","id":"card-1","hint":"H","frontText":"Q","backText":"A","Topic":"T"}]'
      )
    ).toEqual(
      invalid(
        'Card 1: unexpected field "level".',
        'Card 1: unexpected field "hint".',
        'Card 1: unexpected field "Topic".'
      )
    )
  })

  it("keeps the pasted order of integer-like unknown fields", () => {
    expect(
      checkCards(
        '[{"id":"card-1","frontText":"Q","b":"x","2":"y","backText":"A","1":"z","a\\"]{":"w"}]'
      )
    ).toEqual(
      invalid(
        'Card 1: unexpected field "b".',
        'Card 1: unexpected field "2".',
        'Card 1: unexpected field "1".',
        'Card 1: unexpected field "a"]{".'
      )
    )
  })

  it("finds each entry's pasted field order next to other values", () => {
    expect(
      checkCards(
        '[ "text", {"id":"card-1","frontText":{"9":1,"8":2},"backText":"A","10":[{"x":1}],"3":null} ]'
      )
    ).toEqual(
      invalid(
        "Card 1: expected an object.",
        'Card 2: "frontText" must be a non-empty string.',
        'Card 2: unexpected field "10".',
        'Card 2: unexpected field "3".'
      )
    )
  })

  it("rejects an unknown field even when its value is null", () => {
    expect(
      checkCards('[{"id":"card-1","frontText":"Q","backText":"A","hint":null}]')
    ).toEqual(invalid('Card 1: unexpected field "hint".'))
  })

  it("lists missing fields, then wrong optional ones, then unknown ones", () => {
    expect(
      checkCards('[{"id":"","frontText":"Q","topic":null,"level":"easy"}]')
    ).toEqual(
      invalid(
        'Card 1: "id" must be a non-empty string.',
        'Card 1: "backText" must be a non-empty string.',
        'Card 1: "topic" must be a string.',
        'Card 1: unexpected field "level".'
      )
    )
  })

  it("reports unknown fields instead of duplicate ids", () => {
    expect(
      checkCards(
        '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":"card-1","frontText":"Q2","backText":"A2","hint":"H"}]'
      )
    ).toEqual(invalid('Card 2: unexpected field "hint".'))
  })

  it("rejects ids that are the same after trimming", () => {
    expect(
      checkCards(
        '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":" card-1 ","frontText":"Q2","backText":"A2"}]'
      )
    ).toEqual(invalid("Card ids must be unique within an import."))
  })

  it("reports entry problems instead of duplicate ids", () => {
    expect(
      checkCards(
        '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":"card-1","frontText":"Q2"}]'
      )
    ).toEqual(invalid('Card 2: "backText" must be a non-empty string.'))
  })

  it("accepts ids that differ only inside", () => {
    const check = checkCards(
      '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":"card 1","frontText":"Q2","backText":"A2"}]'
    )
    expect(check.kind).toBe("valid")
  })
})
