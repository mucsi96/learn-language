import type { Gender, WordType } from "./api"

/** The Hungarian name of each word type, as the word type label shows it. */
export const wordTypeNames: Record<WordType, string> = {
  VERB: "Ige",
  ADJECTIVE: "Melléknév",
  ADVERB: "Határozószó",
  PRONOUN: "Névmás",
  PREPOSITION: "Elöljárószó",
  CONJUNCTION: "Kötőszó",
  INTERJECTION: "Indulatszó",
  ARTICLE: "Névelő",
  NUMERAL: "Számnév",
  DETERMINER: "Determináns",
  NOUN: "Főnév",
  EXPRESSION: "Kifejezés",
  OTHER: "Egyéb",
}

/** What a card's heading calls its word type: its Hungarian name, or "-" without one. */
export function wordTypeHeading(wordType?: WordType): string {
  return wordType ? wordTypeNames[wordType] : "-"
}

/** The text colour of each word type's label. */
export const wordTypeColors: Record<WordType, string> = {
  VERB: "text-word-type-verb",
  ADJECTIVE: "text-word-type-adjective",
  ADVERB: "text-word-type-adverb",
  PRONOUN: "text-word-type-pronoun",
  PREPOSITION: "text-word-type-preposition",
  CONJUNCTION: "text-word-type-conjunction",
  INTERJECTION: "text-word-type-interjection",
  ARTICLE: "text-word-type-article",
  NUMERAL: "text-word-type-numeral",
  DETERMINER: "text-word-type-determiner",
  NOUN: "text-word-type-noun",
  EXPRESSION: "text-word-type-expression",
  OTHER: "text-word-type-other",
}

/** Each gender's name, as assistive technology reads it. */
export const genderNames: Record<Gender, string> = {
  MASCULINE: "Masculine",
  FEMININE: "Feminine",
  NEUTER: "Neuter",
}

/** The colour of a German word of each gender. */
export const genderColors: Record<Gender, string> = {
  MASCULINE: "text-gender-masculine",
  FEMININE: "text-gender-feminine",
  NEUTER: "text-gender-neuter",
}
