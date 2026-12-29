import type { Gender, WordType } from "@/study/api"
import type {
  EditableExample,
  EditablePicture,
  EditableVocabularyCard,
  Translations,
  VocabularyEdit,
} from "./api"
import type { EditState } from "./edit-state"
import { addPicture, toggleFavourite } from "./pictures"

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

/** A change to the card on the page. */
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
  /** Marks a picture of the example at `index` as a favourite, or takes the mark away. */
  | { type: "toggleFavourite"; index: number; pictureId: string }
  /** Adds a new picture to the example at `index`, before those identified by `before`. */
  | {
      type: "addPicture"
      index: number
      picture: EditablePicture
      before: string[]
    }
  /** Inserts an empty form with `key` so that it becomes the form at `index`. */
  | { type: "insertForm"; index: number; key: string }
  | { type: "changeForm"; index: number; value: string }
  | { type: "removeForm"; index: number }

/** The card as the page starts editing it. */
export function vocabularyDraft(card: EditableVocabularyCard): VocabularyDraft {
  return {
    ...card,
    forms: card.forms.map((value, index) => ({ key: String(index), value })),
  }
}

/**
 * What "Update" sends for a draft: its word, translations, word type, gender,
 * forms (the fields' values in order) and examples with the chosen one and
 * their pictures.
 */
export function vocabularyEdit(draft: VocabularyDraft): VocabularyEdit {
  return {
    type: "VOCABULARY",
    word: draft.word,
    wordType: draft.wordType,
    gender: draft.gender,
    forms: draft.forms.map((form) => form.value),
    translation: draft.translation,
    examples: draft.examples,
  }
}

/** A vocabulary card cannot lose its German word. */
export function hasWord(draft: VocabularyDraft): boolean {
  return draft.word.trim() !== ""
}

/**
 * Whether the card can be approved: its chosen example has a favourite picture,
 * both as shown and in the version that would be saved, which differ only while
 * the German word is empty.
 */
export function canBeApproved({
  draft,
  saveable,
}: EditState<VocabularyDraft>): boolean {
  return hasChosenFavourite(draft) && hasChosenFavourite(saveable)
}

function hasChosenFavourite({ examples }: VocabularyDraft): boolean {
  return examples.some(
    ({ isSelected, pictures }) =>
      isSelected && pictures.some(({ isFavorite }) => isFavorite)
  )
}

/** The draft once the change `action` is made. */
export function applyAction(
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
    case "toggleFavourite":
      return updateExample(card, action.index, (example) => ({
        ...example,
        pictures: toggleFavourite(example.pictures, action.pictureId),
      }))
    case "addPicture":
      return updateExample(card, action.index, (example) => ({
        ...example,
        pictures: addPicture(example.pictures, action.picture, action.before),
      }))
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
