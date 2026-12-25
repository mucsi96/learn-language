import type { Gender, WordType } from "@/study/api"
import type {
  EditableExample,
  EditableVocabularyCard,
  Translations,
} from "./api"

/** A language a German text is translated into, by its code. */
export type TranslationLanguage = keyof Translations

/**
 * A vocabulary card being edited: `draft` is what the page shows, `saveable`
 * what "Update" saves - the last draft whose German word was filled in, or the
 * card as opened, so a card never loses its word.
 */
export type VocabularyEditState = {
  draft: EditableVocabularyCard
  saveable: EditableVocabularyCard
}

/** A change the learner makes on the page. */
export type VocabularyEditAction =
  | { type: "changeWord"; word: string }
  | { type: "changeTranslation"; language: TranslationLanguage; text: string }
  | { type: "changeWordType"; wordType: WordType }
  | { type: "changeGender"; gender: Gender }
  | { type: "changeExampleSentence"; index: number; de: string }
  | {
      type: "changeExampleTranslation"
      index: number
      language: TranslationLanguage
      text: string
    }
  | { type: "chooseExample"; index: number }

/** The editing state of a card just opened. */
export function startEditing(
  card: EditableVocabularyCard
): VocabularyEditState {
  return { draft: card, saveable: card }
}

export function vocabularyEditReducer(
  { draft, saveable }: VocabularyEditState,
  action: VocabularyEditAction
): VocabularyEditState {
  const changed = applyAction(draft, action)
  return {
    draft: changed,
    saveable: changed.word.trim() ? changed : saveable,
  }
}

function applyAction(
  card: EditableVocabularyCard,
  action: VocabularyEditAction
): EditableVocabularyCard {
  switch (action.type) {
    case "changeWord":
      return { ...card, word: action.word }
    case "changeTranslation":
      return {
        ...card,
        translation: { ...card.translation, [action.language]: action.text },
      }
    case "changeWordType":
      return { ...card, wordType: action.wordType }
    case "changeGender":
      return { ...card, gender: action.gender }
    case "changeExampleSentence":
      return updateExample(card, action.index, (example) => ({
        ...example,
        de: action.de,
      }))
    case "changeExampleTranslation":
      return updateExample(card, action.index, (example) => ({
        ...example,
        translation: { ...example.translation, [action.language]: action.text },
      }))
    case "chooseExample":
      return {
        ...card,
        examples: card.examples.map((example, index) => ({
          ...example,
          isSelected: index === action.index,
        })),
      }
  }
}

function updateExample(
  card: EditableVocabularyCard,
  index: number,
  update: (example: EditableExample) => EditableExample
): EditableVocabularyCard {
  return {
    ...card,
    examples: card.examples.map((example, i) =>
      i === index ? update(example) : example
    ),
  }
}
