import type { Gender, WordType } from "@/study/api"
import type {
  EditableExample,
  EditableVocabularyCard,
  Translations,
} from "./api"

/** A language a German text is translated into, by its code. */
export type TranslationLanguage = keyof Translations

/**
 * A form of the word being edited. Its `key` stays with it while forms are
 * inserted or removed around it, so each field keeps its own identity.
 */
export type FormField = { key: string; value: string }

/** A vocabulary card as the page edits it: its forms are fields. */
export type VocabularyDraft = Omit<EditableVocabularyCard, "forms"> & {
  forms: FormField[]
}

/**
 * A vocabulary card being edited: `draft` is what the page shows, `saveable`
 * what "Update" saves - the last draft whose German word was filled in, or the
 * card as opened, so a card never loses its word.
 */
export type VocabularyEditState = {
  draft: VocabularyDraft
  saveable: VocabularyDraft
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
  /** Inserts an empty form with `key` so that it becomes the form at `index`. */
  | { type: "insertForm"; index: number; key: string }
  | { type: "changeForm"; index: number; value: string }
  | { type: "removeForm"; index: number }

/** The editing state of a card just opened. */
export function startEditing(
  card: EditableVocabularyCard
): VocabularyEditState {
  const draft = {
    ...card,
    forms: card.forms.map((value, index) => ({ key: String(index), value })),
  }
  return { draft, saveable: draft }
}

/** The card a draft saves as: its forms are the fields' values in order. */
export function savedCard(draft: VocabularyDraft): EditableVocabularyCard {
  return { ...draft, forms: draft.forms.map((form) => form.value) }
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
  card: VocabularyDraft,
  action: VocabularyEditAction
): VocabularyDraft {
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
    case "insertForm":
      return {
        ...card,
        forms: card.forms.toSpliced(action.index, 0, {
          key: action.key,
          value: "",
        }),
      }
    case "changeForm":
      return {
        ...card,
        forms: card.forms.map((form, index) =>
          index === action.index ? { ...form, value: action.value } : form
        ),
      }
    case "removeForm":
      return { ...card, forms: card.forms.toSpliced(action.index, 1) }
  }
}

function updateExample(
  card: VocabularyDraft,
  index: number,
  update: (example: EditableExample) => EditableExample
): VocabularyDraft {
  return {
    ...card,
    examples: card.examples.map((example, i) =>
      i === index ? update(example) : example
    ),
  }
}
