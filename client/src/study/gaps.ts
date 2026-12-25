/** A run of a grammar sentence: plain text, or the words of one gap. */
export type SentencePart = { text: string; gap: boolean }

/** A bracketed part holding at least one character and no other bracket. */
const gapPattern = /\[([^[\]]+)\]/g

/**
 * Splits a grammar sentence into its plain text and its gaps, the parts
 * marked in square brackets, in order. A gap holds its words without the
 * brackets; empty and unmatched brackets stay plain text as written.
 */
export function sentenceParts(sentence: string): SentencePart[] {
  const parts: SentencePart[] = []
  let rest = 0
  for (const match of sentence.matchAll(gapPattern)) {
    if (match.index > rest) {
      parts.push({ text: sentence.slice(rest, match.index), gap: false })
    }
    parts.push({ text: match[1], gap: true })
    rest = match.index + match[0].length
  }
  if (rest < sentence.length) {
    parts.push({ text: sentence.slice(rest), gap: false })
  }
  return parts
}

/**
 * The grammar sentence as the learner will practise it: each gap replaced by
 * one underscore per character of its words, the rest as written.
 */
export function gapPreview(sentence: string): string {
  return sentenceParts(sentence)
    .map(({ text, gap }) => (gap ? "_".repeat([...text].length) : text))
    .join("")
}

/** The words of each gap of a grammar sentence, in order. */
export function gapWords(sentence: string): string[] {
  return sentenceParts(sentence)
    .filter(({ gap }) => gap)
    .map(({ text }) => text)
}

/**
 * The grammar sentence with the brackets of its gap at `index` removed,
 * keeping that gap's words, the other gaps and the rest as written.
 */
export function withoutGap(sentence: string, index: number): string {
  let gapIndex = 0
  return sentenceParts(sentence)
    .map(({ text, gap }) => (gap && gapIndex++ !== index ? `[${text}]` : text))
    .join("")
}

/**
 * The grammar sentence with its selection `[start, end)` made a gap: the
 * selected words bracketed, any spaces at the selection's edges left outside.
 * Unchanged when nothing but spaces is selected, or the selection holds a
 * bracket, which would break the gaps around it.
 */
export function withGap(sentence: string, start: number, end: number): string {
  const selected = sentence.slice(start, end)
  const words = selected.trim()
  if (words === "" || /[[\]]/.test(words)) return sentence
  const wordsStart = start + selected.indexOf(words)
  const wordsEnd = wordsStart + words.length
  return `${sentence.slice(0, wordsStart)}[${words}]${sentence.slice(wordsEnd)}`
}
