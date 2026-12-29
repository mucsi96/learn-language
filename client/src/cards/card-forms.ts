import type { ComponentType } from "react"
import { gapWords } from "@/study/gaps"
import type { CardEdit, EditableGrammarCard, EditableSentenceCard } from "./api"
import type { SectionLevel } from "./fields"
import { GrammarFields } from "./GrammarFields"
import { hasFavourite } from "./pictures"
import { SentenceFields } from "./SentenceFields"
import {
  hasChosenFavourite,
  hasWord,
  vocabularyEdit,
  type VocabularyDraft,
} from "./vocabulary-edit"
import { VocabularyFields } from "./VocabularyFields"

/** How a kind of card is edited and approved; `T` is its draft. */
export type CardForm<T> = {
  /** The fields, previews and pictures of a draft. */
  Fields: ComponentType<{
    draft: T
    /** Gets how each change turns the latest draft into the next one. */
    onChange: (change: (draft: T) => T) => void
    /** Called once the new pictures of a click are finished. */
    onPicturesFinished?: () => void
    /** The level of the headings of the sections. */
    sectionLevel: SectionLevel
  }>
  /** Whether the draft has what a card of this kind cannot lose. */
  canSave: (draft: T) => boolean
  /** Whether the draft has what a card of this kind needs to be approved. */
  canApprove: (draft: T) => boolean
  /** What saving the draft sends. */
  toEdit: (draft: T) => CardEdit
}

export const vocabularyForm: CardForm<VocabularyDraft> = {
  Fields: VocabularyFields,
  canSave: hasWord,
  canApprove: hasChosenFavourite,
  toEdit: vocabularyEdit,
}

export const sentenceForm: CardForm<EditableSentenceCard> = {
  Fields: SentenceFields,
  canSave: ({ sentence }) => sentence.de.trim() !== "",
  canApprove: ({ sentence }) => hasFavourite(sentence.pictures),
  toEdit: ({ sentence }) => ({ type: "SPEECH", ...sentence }),
}

export const grammarForm: CardForm<EditableGrammarCard> = {
  Fields: GrammarFields,
  canSave: ({ sentence }) => sentence.de.trim() !== "",
  canApprove: ({ sentence }) => gapWords(sentence.de).length > 0,
  // The hint goes as typed; the server trims it.
  toEdit: ({ sentence, hint }) => ({ type: "GRAMMAR", ...sentence, hint }),
}
