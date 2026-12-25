import type { Gender, WordType } from "@/study/api"
import type {
  EditableExample,
  EditableVocabularyCard,
  Translations,
  VocabularyEdit,
} from "./api"
import * as editing from "./edit-state"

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
 * A vocabulary card being edited. Only a draft whose German word is filled in
 * can be saved, so a card never loses its word.
 */
export type VocabularyEditState = editing.EditState<VocabularyDraft>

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
  /** `card`, a version "Update" sent, has been saved. */
  | { type: "saved"; card: VocabularyDraft }

/** The editing state of a card just opened. */
export function startEditing(
  card: EditableVocabularyCard
): VocabularyEditState {
  return editing.startEditing({
    ...card,
    forms: card.forms.map((value, index) => ({ key: String(index), value })),
  })
}

/**
 * What "Update" sends for a draft: its word, translations, word type, gender,
 * forms (the fields' values in order) and examples with the chosen one.
 */
export function vocabularyEdit(draft: VocabularyDraft): VocabularyEdit {
  return {
    type: "VOCABULARY",
    word: draft.word,
    wordType: draft.wordType,
    gender: draft.gender,
    forms: draft.forms.map((form) => form.value),
    translation: draft.translation,
    examples: draft.examples.map(({ de, translation, isSelected }) => ({
      de,
      translation,
      isSelected,
    })),
  }
}

export function vocabularyEditReducer(
  state: VocabularyEditState,
  action: VocabularyEditAction
): VocabularyEditState {
  return action.type === "saved"
    ? editing.markSaved(state, action.card)
    : editing.change(state, applyAction(state.draft, action), hasWord)
}

function hasWord(draft: VocabularyDraft): boolean {
  return draft.word.trim() !== ""
}

function applyAction(
  card: VocabularyDraft,
  action: Exclude<VocabularyEditAction, { type: "saved" }>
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
