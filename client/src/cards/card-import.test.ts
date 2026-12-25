import { describe, expect, it } from "vitest"
import { cardTypeOrder, cardTypes, checkCards } from "./card-import"

const invalid = (...problems: string[]) => ({ kind: "invalid", problems })

describe("cardTypes", () => {
  it("lists the card types in the order they are offered", () => {
    expect(cardTypeOrder).toEqual(["VOCABULARY", "SPEECH", "GRAMMAR", "SIMPLE"])
    expect(cardTypeOrder.map((type) => cardTypes[type].label)).toEqual([
      "Vocabulary",
      "Speech",
      "Grammar",
      "Simple",
    ])
  })

  it.each(cardTypeOrder)(
    "shows every field %s cards take, in order, in its example",
    (type) => {
      const { required, optional, example } = cardTypes[type]
      expect(example).toHaveLength(1)
      expect(Object.keys(example[0])).toEqual([...required, ...optional])
    }
  )

  it("describes vocabulary cards with every field they take", () => {
    expect(cardTypes.VOCABULARY).toEqual({
      label: "Vocabulary",
      required: ["id", "word"],
      optional: ["hu", "en", "ch", "example"],
      example: [
        {
          id: "vocabulary-1",
          word: "das Haus",
          hu: "ház",
          en: "house",
          ch: "s Huus",
          example: "Das Haus ist groß.",
        },
      ],
    })
  })

  it("describes speech cards with every field they take", () => {
    expect(cardTypes.SPEECH).toEqual({
      label: "Speech",
      required: ["id", "sentence"],
      optional: ["hu", "en", "ch"],
      example: [
        {
          id: "speech-1",
          sentence: "Wie geht es dir?",
          hu: "Hogy vagy?",
          en: "How are you?",
          ch: "Wie gahts dir?",
        },
      ],
    })
  })

  it("describes grammar cards with every field they take", () => {
    expect(cardTypes.GRAMMAR).toEqual({
      label: "Grammar",
      required: ["id", "sentence"],
      optional: ["hu", "grammarTopic", "hint"],
      example: [
        {
          id: "grammar-1",
          sentence: "Ich bin gestern nach Hause gegangen.",
          hu: "Tegnap hazamentem.",
          grammarTopic: "Perfekt",
          hint: "Use sein with movement verbs.",
        },
      ],
    })
  })

  it("describes simple cards with every field they take", () => {
    expect(cardTypes.SIMPLE).toEqual({
      label: "Simple",
      required: ["id", "frontText", "backText"],
      optional: ["topic", "category"],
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
    expect(checkCards(text, "SIMPLE")).toEqual({ kind: "empty" })
  })

  it.each(["not valid json", "[{]", "{"])(
    "reports %j as invalid JSON with the parser's description",
    (text) => {
      const check = checkCards(text, "SIMPLE")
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
      expect(checkCards(text, "SIMPLE")).toEqual(
        invalid("Expected a JSON array of cards.")
      )
    }
  )

  it("reports an empty array", () => {
    expect(checkCards(" [] ", "SIMPLE")).toEqual(
      invalid("The array contains no cards.")
    )
  })

  it.each([
    ["a string", '"card-2"'],
    ["a number", "2"],
    ["an array", '["card-2"]'],
    ["null", "null"],
    ["a boolean", "false"],
  ])("reports an entry that is %s as not an object", (_, entry) => {
    expect(
      checkCards(
        `[{"id":"card-1","frontText":"Q","backText":"A"},${entry}]`,
        "SIMPLE"
      )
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
    expect(checkCards(`[${entry}]`, "SIMPLE")).toEqual(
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
      checkCards(
        `[{"id":"card-1","frontText":"Q","backText":"A",${field}}]`,
        "SIMPLE"
      )
    ).toEqual(invalid(`Card 1: "${name}" must be a string.`))
  })

  it("lists the required fields in order, then the optional ones", () => {
    expect(checkCards('[{"category":1,"topic":null}]', "SIMPLE")).toEqual(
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
        '[{"id":"card-1","frontText":"Question without an answer"},"card-2",{"id":"card-3","backText":"Answer without a question"}]',
        "SIMPLE"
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
        ]),
        "SIMPLE"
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
      checkCards(
        '[{"id":"card-1","frontText":"Q","backText":"A","hint":"H"}]',
        "SIMPLE"
      )
    ).toEqual(invalid('Card 1: unexpected field "hint".'))
  })

  it("lists unknown fields in the entry's own order", () => {
    expect(
      checkCards(
        '[{"level":"easy","id":"card-1","hint":"H","frontText":"Q","backText":"A","Topic":"T"}]',
        "SIMPLE"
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
        '[{"id":"card-1","frontText":"Q","b":"x","2":"y","backText":"A","1":"z","a\\"]{":"w"}]',
        "SIMPLE"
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
        '[ "text", {"id":"card-1","frontText":{"9":1,"8":2},"backText":"A","10":[{"x":1}],"3":null} ]',
        "SIMPLE"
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
      checkCards(
        '[{"id":"card-1","frontText":"Q","backText":"A","hint":null}]',
        "SIMPLE"
      )
    ).toEqual(invalid('Card 1: unexpected field "hint".'))
  })

  it("lists missing fields, then wrong optional ones, then unknown ones", () => {
    expect(
      checkCards(
        '[{"id":"","frontText":"Q","topic":null,"level":"easy"}]',
        "SIMPLE"
      )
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
        '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":"card-1","frontText":"Q2","backText":"A2","hint":"H"}]',
        "SIMPLE"
      )
    ).toEqual(invalid('Card 2: unexpected field "hint".'))
  })

  it("rejects ids that are the same after trimming", () => {
    expect(
      checkCards(
        '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":" card-1 ","frontText":"Q2","backText":"A2"}]',
        "SIMPLE"
      )
    ).toEqual(invalid("Card ids must be unique within an import."))
  })

  it("reports entry problems instead of duplicate ids", () => {
    expect(
      checkCards(
        '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":"card-1","frontText":"Q2"}]',
        "SIMPLE"
      )
    ).toEqual(invalid('Card 2: "backText" must be a non-empty string.'))
  })

  it("accepts ids that differ only inside", () => {
    const check = checkCards(
      '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":"card 1","frontText":"Q2","backText":"A2"}]',
      "SIMPLE"
    )
    expect(check.kind).toBe("valid")
  })

  it("checks the entries against the chosen card type", () => {
    const entry = '[{"id":"card-1","frontText":"Q","backText":"A"}]'
    expect(checkCards(entry, "SIMPLE").kind).toBe("valid")
    expect(checkCards(entry, "VOCABULARY")).toEqual(
      invalid(
        'Card 1: "word" must be a non-empty string.',
        'Card 1: unexpected field "frontText".',
        'Card 1: unexpected field "backText".'
      )
    )
  })
})

describe("checkCards for vocabulary cards", () => {
  it("accepts a vocabulary card with every field and keeps them as given", () => {
    const card = {
      id: "vocabulary-1",
      word: " das Haus ",
      hu: "ház",
      en: "house",
      ch: "s Huus",
      example: "Das Haus ist groß.",
    }
    expect(checkCards(JSON.stringify([card]), "VOCABULARY")).toEqual({
      kind: "valid",
      cards: [card],
    })
  })

  it("accepts a vocabulary card with only its id and word", () => {
    expect(checkCards('[{"id":"v-1","word":"Haus"}]', "VOCABULARY")).toEqual({
      kind: "valid",
      cards: [{ id: "v-1", word: "Haus" }],
    })
  })

  it.each([
    ["missing", '{"id":"v-1"}'],
    ["empty", '{"id":"v-1","word":""}'],
    ["only white space", '{"id":"v-1","word":"  "}'],
    ["a number", '{"id":"v-1","word":7}'],
  ])("reports a word that is %s", (_, entry) => {
    expect(checkCards(`[${entry}]`, "VOCABULARY")).toEqual(
      invalid('Card 1: "word" must be a non-empty string.')
    )
  })

  it.each(["hu", "en", "ch", "example"])(
    "reports an optional %s that is not text",
    (field) => {
      expect(
        checkCards(`[{"id":"v-1","word":"Haus","${field}":null}]`, "VOCABULARY")
      ).toEqual(invalid(`Card 1: "${field}" must be a string.`))
    }
  )

  it.each(["frontText", "backText", "topic", "category", "sentence", "hint"])(
    "rejects %s, a field vocabulary cards do not have",
    (field) => {
      expect(
        checkCards(`[{"id":"v-1","word":"Haus","${field}":"x"}]`, "VOCABULARY")
      ).toEqual(invalid(`Card 1: unexpected field "${field}".`))
    }
  )

  it("lists missing fields, then wrong optional ones, then unknown ones", () => {
    expect(
      checkCards(
        '[{"sentence":"Das Haus ist groß.","example":7,"hu":false}]',
        "VOCABULARY"
      )
    ).toEqual(
      invalid(
        'Card 1: "id" must be a non-empty string.',
        'Card 1: "word" must be a non-empty string.',
        'Card 1: "hu" must be a string.',
        'Card 1: "example" must be a string.',
        'Card 1: unexpected field "sentence".'
      )
    )
  })

  it("names the position of a later entry's problem", () => {
    expect(
      checkCards(
        '[{"id":"v-1","word":"Haus"},{"id":"v-2","word":"Baum"},{"id":"v-3"}]',
        "VOCABULARY"
      )
    ).toEqual(invalid('Card 3: "word" must be a non-empty string.'))
  })

  it("rejects vocabulary ids that are the same after trimming", () => {
    expect(
      checkCards(
        '[{"id":"v-1","word":"Haus"},{"id":" v-1","word":"Baum"}]',
        "VOCABULARY"
      )
    ).toEqual(invalid("Card ids must be unique within an import."))
  })
})

describe("checkCards for speech cards", () => {
  it("accepts a speech card with every field and keeps them as given", () => {
    const card = {
      id: "speech-1",
      sentence: " Wie geht es dir? ",
      hu: "Hogy vagy?",
      en: "How are you?",
      ch: "Wie gahts dir?",
    }
    expect(checkCards(JSON.stringify([card]), "SPEECH")).toEqual({
      kind: "valid",
      cards: [card],
    })
  })

  it("accepts a speech card with some translations", () => {
    expect(
      checkCards(
        '[{"id":"saetze-abend","sentence":"Guten Abend!","hu":"Jó estét!","ch":"Guete Abig!"}]',
        "SPEECH"
      )
    ).toEqual({
      kind: "valid",
      cards: [
        {
          id: "saetze-abend",
          sentence: "Guten Abend!",
          hu: "Jó estét!",
          ch: "Guete Abig!",
        },
      ],
    })
  })

  it.each([
    ["missing", '{"id":"s-1"}'],
    ["empty", '{"id":"s-1","sentence":""}'],
    ["only white space", '{"id":"s-1","sentence":" \\t "}'],
    ["null", '{"id":"s-1","sentence":null}'],
  ])("reports a sentence that is %s", (_, entry) => {
    expect(checkCards(`[${entry}]`, "SPEECH")).toEqual(
      invalid('Card 1: "sentence" must be a non-empty string.')
    )
  })

  it.each(["hu", "en", "ch"])(
    "reports an optional %s that is not text",
    (field) => {
      expect(
        checkCards(
          `[{"id":"s-1","sentence":"Hallo!","${field}":123}]`,
          "SPEECH"
        )
      ).toEqual(invalid(`Card 1: "${field}" must be a string.`))
    }
  )

  it.each(["hint", "grammarTopic", "word", "example", "frontText", "topic"])(
    "rejects %s, a field speech cards do not have",
    (field) => {
      expect(
        checkCards(
          `[{"id":"s-1","sentence":"Guten Tag!","${field}":"x"}]`,
          "SPEECH"
        )
      ).toEqual(invalid(`Card 1: unexpected field "${field}".`))
    }
  )

  it("lists missing fields, then wrong optional ones, then unknown ones", () => {
    expect(
      checkCards('[{"hint":"Greeting","ch":1,"en":null,"id":"s-1"}]', "SPEECH")
    ).toEqual(
      invalid(
        'Card 1: "sentence" must be a non-empty string.',
        'Card 1: "en" must be a string.',
        'Card 1: "ch" must be a string.',
        'Card 1: unexpected field "hint".'
      )
    )
  })

  it("names the position of a later entry's problem", () => {
    expect(
      checkCards(
        '[{"id":"s-1","sentence":"Guten Tag!"},{"id":"s-2"}]',
        "SPEECH"
      )
    ).toEqual(invalid('Card 2: "sentence" must be a non-empty string.'))
  })
})

describe("checkCards for grammar cards", () => {
  it("accepts a grammar card with every field and keeps them as given", () => {
    const card = {
      id: "grammar-1",
      sentence: " Ich bin gestern nach Hause gegangen. ",
      hu: "Tegnap hazamentem.",
      grammarTopic: "Perfekt",
      hint: "Use sein with movement verbs.",
    }
    expect(checkCards(JSON.stringify([card]), "GRAMMAR")).toEqual({
      kind: "valid",
      cards: [card],
    })
  })

  it("accepts a grammar card with only its sentence", () => {
    expect(
      checkCards(
        '[{"id":"grammatik-perfekt","sentence":"Ich bin nach Hause gegangen."}]',
        "GRAMMAR"
      )
    ).toEqual({
      kind: "valid",
      cards: [
        { id: "grammatik-perfekt", sentence: "Ich bin nach Hause gegangen." },
      ],
    })
  })

  it.each([
    ["missing", '{"id":"g-1"}'],
    ["empty", '{"id":"g-1","sentence":""}'],
    ["only white space", '{"id":"g-1","sentence":" \\t "}'],
    ["null", '{"id":"g-1","sentence":null}'],
  ])("reports a sentence that is %s", (_, entry) => {
    expect(checkCards(`[${entry}]`, "GRAMMAR")).toEqual(
      invalid('Card 1: "sentence" must be a non-empty string.')
    )
  })

  it.each(["hu", "grammarTopic", "hint"])(
    "reports an optional %s that is not text",
    (field) => {
      expect(
        checkCards(
          `[{"id":"g-1","sentence":"Ich gehe.","${field}":123}]`,
          "GRAMMAR"
        )
      ).toEqual(invalid(`Card 1: "${field}" must be a string.`))
    }
  )

  it.each(["en", "ch", "word", "example", "frontText", "topic"])(
    "rejects %s, a field grammar cards do not have",
    (field) => {
      expect(
        checkCards(
          `[{"id":"g-1","sentence":"Ich gehe.","${field}":"x"}]`,
          "GRAMMAR"
        )
      ).toEqual(invalid(`Card 1: unexpected field "${field}".`))
    }
  )

  it("lists missing fields, then wrong optional ones, then unknown ones", () => {
    expect(
      checkCards(
        '[{"en":"I go.","hint":false,"hu":null,"id":"g-1","ch":"I gang."}]',
        "GRAMMAR"
      )
    ).toEqual(
      invalid(
        'Card 1: "sentence" must be a non-empty string.',
        'Card 1: "hu" must be a string.',
        'Card 1: "hint" must be a string.',
        'Card 1: unexpected field "en".',
        'Card 1: unexpected field "ch".'
      )
    )
  })

  it("checks the same text against each card type's own fields", () => {
    const text = '[{"id":"mixed-1","sentence":"Guten Tag!"}]'
    expect(checkCards(text, "SPEECH").kind).toBe("valid")
    expect(checkCards(text, "GRAMMAR").kind).toBe("valid")
    expect(checkCards(text, "VOCABULARY")).toEqual(
      invalid(
        'Card 1: "word" must be a non-empty string.',
        'Card 1: unexpected field "sentence".'
      )
    )
  })
})
