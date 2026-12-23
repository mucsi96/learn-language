/** Legacy `word-type-translations.ts`: the chip's Hungarian name and colour per word type. */
const WORD_TYPES: Record<string, { name: string; className: string }> = {
  VERB: { name: "Ige", className: "bg-word-type-verb" },
  ADJECTIVE: { name: "Melléknév", className: "bg-word-type-adjective" },
  ADVERB: { name: "Határozószó", className: "bg-word-type-adverb" },
  PRONOUN: { name: "Névmás", className: "bg-word-type-pronoun" },
  PREPOSITION: { name: "Elöljárószó", className: "bg-word-type-preposition" },
  CONJUNCTION: { name: "Kötőszó", className: "bg-word-type-conjunction" },
  INTERJECTION: { name: "Indulatszó", className: "bg-word-type-interjection" },
  ARTICLE: { name: "Névelő", className: "bg-word-type-article" },
  NUMERAL: { name: "Számnév", className: "bg-word-type-numeral" },
  DETERMINER: { name: "Determináns", className: "bg-word-type-determiner" },
  NOUN: { name: "Főnév", className: "bg-word-type-noun" },
  EXPRESSION: { name: "Kifejezés", className: "bg-word-type-expression" },
  OTHER: { name: "Egyéb", className: "bg-word-type-other" },
}

export function wordTypeInfo(type: string | null | undefined) {
  return type ? WORD_TYPES[type] : undefined
}
