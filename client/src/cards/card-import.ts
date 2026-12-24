/** A simple question/answer card as the learner pastes it, texts as given. */
export type SimpleCard = {
  id: string
  /** The question, in Markdown. */
  frontText: string
  /** The answer, in Markdown. */
  backText: string
  topic?: string
  category?: string
}

/** The card types a JSON source can hold, as the source stores them. */
export type CardType = "SIMPLE"

/** Per card type, its name for the learner and the JSON structure it expects. */
export const cardTypes: Record<
  CardType,
  { label: string; example: Record<string, string>[] }
> = {
  SIMPLE: {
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
  },
}

/** What the pasted text holds: nothing yet, problems to fix, or cards to import. */
export type CardsCheck =
  | { kind: "empty" }
  | { kind: "invalid"; problems: string[] }
  | { kind: "valid"; cards: SimpleCard[] }

const requiredFields = ["id", "frontText", "backText"] as const
const optionalFields = ["topic", "category"] as const

const invalid = (...problems: string[]): CardsCheck => ({
  kind: "invalid",
  problems,
})

/**
 * Checks the pasted text before anything is saved: first that it is JSON, then
 * a non-empty array, then every entry against the simple card rules, and only
 * when every entry follows them, that no two ids are the same once trimmed.
 */
export function checkCards(text: string): CardsCheck {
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
  const problems = entries.flatMap((entry: unknown, index) =>
    entryProblems(entry).map((problem) => `Card ${index + 1}: ${problem}`)
  )
  if (problems.length) {
    return invalid(...problems)
  }
  const cards = (entries as Record<string, string>[]).map(toCard)
  const ids = new Set(cards.map((card) => card.id.trim()))
  if (ids.size < cards.length) {
    return invalid("Card ids must be unique within an import.")
  }
  return { kind: "valid", cards }
}

/** The problems of one entry, in the order the learner should fix them. */
function entryProblems(entry: unknown): string[] {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
    return ["expected an object."]
  }
  const fields = entry as Record<string, unknown>
  return [
    ...requiredFields
      .filter((field) => !isText(fields[field]) || !fields[field].trim())
      .map((field) => `"${field}" must be a non-empty string.`),
    ...optionalFields
      .filter((field) => field in fields && !isText(fields[field]))
      .map((field) => `"${field}" must be a string.`),
  ]
}

function isText(value: unknown): value is string {
  return typeof value === "string"
}

function toCard(entry: Record<string, string>): SimpleCard {
  const card: SimpleCard = {
    id: entry.id,
    frontText: entry.frontText,
    backText: entry.backText,
  }
  for (const field of optionalFields) {
    if (field in entry) {
      card[field] = entry[field]
    }
  }
  return card
}
