import type { ComponentType } from "react"
import { gapWords } from "@/study/gaps"
import { wordTypeHeading } from "@/study/vocabulary"
import type {
  CardEdit,
  EditableCard,
  EditableCardBase,
  EditableGrammarCard,
  EditableSentenceCard,
  EditableSimpleCard,
} from "./api"
import type { SectionLevel } from "./fields"
import { GrammarFields } from "./GrammarFields"
import { hasFavourite } from "./pictures"
import { SentenceFields } from "./SentenceFields"
import { SimpleFields } from "./SimpleFields"
import {
  hasChosenFavourite,
  hasWord,
  vocabularyDraft,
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
  /** The text a card is headed by and what its kind is called. */
  heading: (draft: T) => { text: string; kind: string }
}

const vocabularyForm: CardForm<VocabularyDraft> = {
  Fields: VocabularyFields,
  canSave: hasWord,
  canApprove: hasChosenFavourite,
  toEdit: vocabularyEdit,
  heading: ({ word, wordType }) => ({
    text: word,
    kind: wordTypeHeading(wordType),
  }),
}

const sentenceForm: CardForm<EditableSentenceCard> = {
  Fields: SentenceFields,
  canSave: ({ sentence }) => sentence.de.trim() !== "",
  canApprove: ({ sentence }) => hasFavourite(sentence.pictures),
  toEdit: ({ sentence }) => ({ type: "SPEECH", ...sentence }),
  heading: ({ sentence }) => ({ text: sentence.de, kind: "Sentence" }),
}

const grammarForm: CardForm<EditableGrammarCard> = {
  Fields: GrammarFields,
  canSave: ({ sentence }) => sentence.de.trim() !== "",
  canApprove: ({ sentence }) => gapWords(sentence.de).length > 0,
  // The hint goes as typed; the server trims it.
  toEdit: ({ sentence, hint }) => ({ type: "GRAMMAR", ...sentence, hint }),
  heading: ({ sentence }) => ({ text: sentence.de, kind: "Grammar" }),
}

const simpleForm: CardForm<EditableSimpleCard> = {
  Fields: SimpleFields,
  canSave: hasFrontAndBack,
  canApprove: hasFrontAndBack,
  // The topic and category go as typed; the server trims them.
  toEdit: ({ frontText, backText, topic, category }) => ({
    type: "SIMPLE",
    frontText,
    backText,
    topic,
    category,
  }),
  heading: ({ frontText }) => ({ text: frontText, kind: "Simple" }),
}

function hasFrontAndBack({ frontText, backText }: EditableSimpleCard): boolean {
  return frontText.trim() !== "" && backText.trim() !== ""
}

/** Renders `card` with the draft its editing starts from and the form of its kind. */
export function withForm<R>(
  card: EditableCard,
  render: <T extends EditableCardBase>(draft: T, form: CardForm<T>) => R
): R {
  switch (card.type) {
    case "VOCABULARY":
      return render(vocabularyDraft(card), vocabularyForm)
    case "SPEECH":
      return render(card, sentenceForm)
    case "GRAMMAR":
      return render(card, grammarForm)
    case "SIMPLE":
      return render(card, simpleForm)
  }
}
