/** A word of a word list, as the server takes it. */
export type ListedWord = {
  /** The German word in its basic form. */
  lemma: string
  /** How often the text has it. */
  count: number
  /** Examples of its use. */
  sentences: string[]
  wordType?: string
  article?: string
}

/** What a file holds: problems to show, each a line, or the words to upload. */
export type WordListCheck =
  | { kind: "invalid"; problems: string[] }
  | { kind: "valid"; words: ListedWord[] }

/** How many problems are listed; the others are only counted. */
const maxProblems = 5

const invalid = (...problems: string[]): WordListCheck => ({
  kind: "invalid",
  problems,
})

const notJson = (error: Error) => invalid(`Invalid JSON: ${error.message}`)

/** Reads and checks a file. One that cannot be read, such as a folder, is no word list. */
export function readWordList(file: Pick<Blob, "text">): Promise<WordListCheck> {
  return file.text().then(checkWordList, notJson)
}

/**
 * Checks the text of a file before anything is uploaded: first that it is JSON,
 * then a list with words, as an array or under "words", then every word.
 */
export function checkWordList(text: string): WordListCheck {
  let content: unknown
  try {
    content = JSON.parse(text)
  } catch (error) {
    return notJson(error as Error)
  }
  const entries = isObject(content) ? content.words : content
  if (!Array.isArray(entries)) {
    return invalid('Expected an object with a "words" array.')
  }
  if (!entries.length) {
    return invalid("The word list is empty.")
  }
  const problems = entries.flatMap((entry: unknown, index) =>
    wordProblems(entry).map((problem) => `Word ${index + 1}: ${problem}`)
  )
  if (problems.length > maxProblems) {
    return invalid(
      ...problems.slice(0, maxProblems),
      `… and ${problems.length - maxProblems} more problems.`
    )
  }
  if (problems.length) {
    return invalid(...problems)
  }
  return { kind: "valid", words: entries.map(toListedWord) }
}

/** The problems of one entry, in the order the learner should fix them. */
function wordProblems(entry: unknown): string[] {
  if (!isObject(entry)) return ["expected an object."]
  const { lemma, count, sentences } = entry
  return [
    ...(isText(lemma) && lemma.trim()
      ? []
      : ['"lemma" must be a non-empty string.']),
    ...(typeof count === "number" ? [] : ['"count" must be a number.']),
    ...(Array.isArray(sentences) && sentences.every(isText)
      ? []
      : ['"sentences" must be an array of strings.']),
  ]
}

/** An entry without problems, reduced to what the server takes. */
function toListedWord(
  entry: Pick<ListedWord, "lemma" | "count" | "sentences"> & {
    word_type?: unknown
    article?: unknown
  }
): ListedWord {
  const { lemma, count, sentences, word_type: wordType, article } = entry
  return {
    lemma,
    count,
    sentences,
    ...(isText(wordType) && { wordType }),
    ...(isText(article) && { article }),
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === "string"
}
