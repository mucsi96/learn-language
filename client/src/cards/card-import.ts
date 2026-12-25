/** The card types a JSON source can hold, as the source stores them. */
export type CardType = "VOCABULARY" | "SPEECH" | "GRAMMAR" | "SIMPLE"

/** The card types in the order they are offered. */
export const cardTypeOrder: readonly CardType[] = [
  "VOCABULARY",
  "SPEECH",
  "GRAMMAR",
  "SIMPLE",
]

/** A card as the learner pastes it, texts as given. */
export type CardEntry = { id: string } & Record<string, string>

/**
 * Per card type, its name for the learner, the fields an entry must have and
 * may have, each in the order problems are reported, and the JSON structure
 * shown as an example.
 */
export const cardTypes: Record<
  CardType,
  {
    label: string
    required: readonly string[]
    optional: readonly string[]
    example: Record<string, string>[]
  }
> = {
  VOCABULARY: {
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
  },
  SPEECH: {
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
  },
  GRAMMAR: {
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
  },
  SIMPLE: {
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
  },
}

/** What the pasted text holds: nothing yet, problems to fix, or cards to import. */
export type CardsCheck =
  | { kind: "empty" }
  | { kind: "invalid"; problems: string[] }
  | { kind: "valid"; cards: CardEntry[] }

const invalid = (...problems: string[]): CardsCheck => ({
  kind: "invalid",
  problems,
})

/**
 * Checks the pasted text before anything is saved: first that it is JSON, then
 * a non-empty array, then every entry against the fields of the card type, and
 * only when every entry follows them, that no two ids are the same once trimmed.
 */
export function checkCards(text: string, type: CardType): CardsCheck {
  if (!text.trim()) {
    return { kind: "empty" }
  }
  let entries: unknown
  try {
    entries = JSON.parse(text)
  } catch (error) {
    return invalid(`Invalid JSON: ${(error as Error).message}`)
  }
  if (!Array.isArray(entries)) {
    return invalid("Expected a JSON array of cards.")
  }
  if (!entries.length) {
    return invalid("The array contains no cards.")
  }
  const fieldOrders = pastedFieldOrders(text)
  const problems = entries.flatMap((entry: unknown, index) =>
    entryProblems(entry, type, fieldOrders[index] ?? []).map(
      (problem) => `Card ${index + 1}: ${problem}`
    )
  )
  if (problems.length) {
    return invalid(...problems)
  }
  const cards = entries as CardEntry[]
  const ids = new Set(cards.map((card) => card.id.trim()))
  if (ids.size < cards.length) {
    return invalid("Card ids must be unique within an import.")
  }
  return { kind: "valid", cards }
}

/**
 * The problems of one entry of the card type, in the order the learner should
 * fix them. Unknown fields follow `fieldOrder`, the entry's fields as pasted.
 */
function entryProblems(
  entry: unknown,
  type: CardType,
  fieldOrder: string[]
): string[] {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
    return ["expected an object."]
  }
  const fields = entry as Record<string, unknown>
  const { required, optional } = cardTypes[type]
  return [
    ...required
      .filter((field) => !isText(fields[field]) || !fields[field].trim())
      .map((field) => `"${field}" must be a non-empty string.`),
    ...optional
      .filter((field) => field in fields && !isText(fields[field]))
      .map((field) => `"${field}" must be a string.`),
    ...fieldOrder
      .filter((field) => !required.includes(field) && !optional.includes(field))
      .map((field) => `unexpected field "${field}".`),
  ]
}

/**
 * The field names of each object entry of a valid JSON array, in the order they
 * were pasted, indexed like the entries. `JSON.parse` cannot give this order:
 * objects list integer-like keys first, in ascending order. A name given twice
 * counts once, where it first appears.
 */
function pastedFieldOrders(json: string): string[][] {
  const orders: string[][] = []
  const open: string[] = []
  let entry = 0
  let expectingName = false
  for (let at = 0; at < json.length; at++) {
    const char = json[at]
    if (char === '"') {
      let end = at + 1
      while (json[end] !== '"') {
        end += json[end] === "\\" ? 2 : 1
      }
      if (expectingName && open.length === 2) {
        const name: string = JSON.parse(json.slice(at, end + 1))
        if (!orders[entry].includes(name)) {
          orders[entry].push(name)
        }
      }
      expectingName = false
      at = end
    } else if (char === "{" || char === "[") {
      open.push(char)
      expectingName = char === "{"
      if (char === "{" && open.length === 2) {
        orders[entry] = []
      }
    } else if (char === "}" || char === "]") {
      open.pop()
    } else if (char === ",") {
      expectingName = open.at(-1) === "{"
      if (open.length === 1) {
        entry++
      }
    }
  }
  return orders
}

function isText(value: unknown): value is string {
  return typeof value === "string"
}
