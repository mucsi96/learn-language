import {
  Add01Icon,
  Delete02Icon,
  RowInsertIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Gender, WordType } from "@/study/api"
import {
  genderColors,
  genderNames,
  wordTypeColors,
  wordTypeNames,
} from "@/study/vocabulary"
import type {
  EditableExample,
  EditableVocabularyCard,
  Translations,
} from "./api"
import { CardHeader } from "./CardHeader"
import { Section, TextField } from "./fields"
import { PictureEditor } from "./PictureEditor"
import { useCardEditor } from "./useCardEditor"
import {
  applyAction,
  canBeApproved,
  hasWord,
  vocabularyDraft,
  vocabularyEdit,
  type FormField,
  type TranslationLanguage,
  type VocabularyEditAction,
} from "./vocabulary-edit"

const wordTypeItems = Object.entries(wordTypeNames).map(([value, label]) => ({
  value: value as WordType,
  label,
}))

const genderItems = Object.entries(genderNames).map(([value, label]) => ({
  value: value as Gender,
  label,
}))

/**
 * A vocabulary card's heading row and fields: its German word and
 * translations, word type and, for a noun, gender, its forms, and its examples
 * with the one it shows while studying and their pictures with their favourite
 * marks. The changes stay here until "Update", "Remove flag", "Mark as reviewed",
 * offered while the card waits in review, or finished new pictures save them;
 * `kind` is the heading, from the saved card.
 */
export function VocabularyEditor({
  card,
  kind,
}: {
  card: EditableVocabularyCard
  kind: string
}) {
  const { state, draft, change, finishPictures, approve, headerProps } =
    useCardEditor(vocabularyDraft(card), hasWord, vocabularyEdit)
  const dispatch = (action: VocabularyEditAction) =>
    change((draft) => applyAction(draft, action))
  const chosen = draft.examples.findIndex((example) => example.isSelected)

  return (
    <>
      <CardHeader
        {...headerProps}
        kind={kind}
        approval={
          card.readiness === "IN_REVIEW"
            ? {
                available: canBeApproved(state),
                onApprove: approve,
              }
            : undefined
        }
      />
      <div className="flex flex-col gap-8">
        <TranslationFields
          german={draft.word}
          translation={draft.translation}
          nameOf={(language) => `${language} translation`}
          onGermanChange={(word) => dispatch({ type: "changeWord", word })}
          onTranslationChange={(language, text) =>
            dispatch({ type: "changeTranslation", language, text })
          }
        />
        <div className="flex flex-wrap gap-4">
          <ChoiceField
            label="Type"
            name="Word type"
            items={wordTypeItems}
            colors={wordTypeColors}
            value={draft.wordType ?? null}
            onChange={(wordType) =>
              dispatch({ type: "changeWordType", wordType })
            }
          />
          {draft.wordType === "NOUN" && (
            <ChoiceField
              label="Gender"
              name="Gender"
              items={genderItems}
              colors={genderColors}
              value={draft.gender ?? null}
              onChange={(gender) => dispatch({ type: "changeGender", gender })}
            />
          )}
        </div>
        <Section title="Forms">
          <FormFields forms={draft.forms} dispatch={dispatch} />
        </Section>
        <Section title="Examples">
          <RadioGroup
            aria-label="Chosen example"
            value={chosen >= 0 ? String(chosen) : null}
            onValueChange={(value) =>
              dispatch({ type: "chooseExample", index: Number(value) })
            }
            className="gap-6"
          >
            {draft.examples.map((example, index) => (
              <ExampleFields
                key={index}
                example={example}
                index={index}
                dispatch={dispatch}
                onPicturesFinished={finishPictures}
              />
            ))}
          </RadioGroup>
        </Section>
      </div>
    </>
  )
}

/** The languages a German text is shown in, in the order their fields appear. */
type Language = "German" | "Hungarian" | "Swiss German" | "English"

/**
 * A German text and its translations, one field per language, each labelled
 * by the language and named for assistive technology by `nameOf`.
 */
function TranslationFields({
  german,
  translation,
  nameOf,
  onGermanChange,
  onTranslationChange,
}: {
  german: string
  translation: Translations
  nameOf: (language: Language) => string
  onGermanChange: (text: string) => void
  onTranslationChange: (language: TranslationLanguage, text: string) => void
}) {
  const translations: [Language, TranslationLanguage][] = [
    ["Hungarian", "hu"],
    ["Swiss German", "ch"],
    ["English", "en"],
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField
        label="German"
        name={nameOf("German")}
        value={german}
        onChange={onGermanChange}
      />
      {translations.map(([language, code]) => (
        <TextField
          key={language}
          label={language}
          name={nameOf(language)}
          value={translation[code] ?? ""}
          onChange={(text) => onTranslationChange(code, text)}
        />
      ))}
    </div>
  )
}

/**
 * A choice among `items`, each option shown in its colour from `colors`.
 * Shows nothing chosen while `value` is null.
 */
function ChoiceField<T extends string>({
  label,
  name,
  items,
  colors,
  value,
  onChange,
}: {
  label: string
  name: string
  items: { value: T; label: string }[]
  colors: Record<T, string>
  value: T | null
  onChange: (value: T) => void
}) {
  const id = useId()
  return (
    <Field className="w-auto">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={items}
        value={value}
        onValueChange={(chosen) => {
          if (chosen !== null) onChange(chosen)
        }}
      >
        <SelectTrigger id={id} aria-label={name} className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              <span className={colors[item.value]}>{item.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/**
 * The word's forms, each with buttons to insert an empty form below it and to
 * remove it, then a button adding an empty form at the end.
 */
function FormFields({
  forms,
  dispatch,
}: {
  forms: FormField[]
  dispatch: (action: VocabularyEditAction) => void
}) {
  const insertForm = (index: number) =>
    dispatch({ type: "insertForm", index, key: crypto.randomUUID() })
  return (
    <>
      {forms.map((form, index) => (
        <div
          key={form.key}
          role="group"
          aria-label={`Form ${index + 1}`}
          className="flex items-center gap-2"
        >
          <Input
            aria-label="Form"
            value={form.value}
            onChange={(event) =>
              dispatch({ type: "changeForm", index, value: event.target.value })
            }
            className="w-full min-w-0"
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Insert form below"
            title="Insert form below"
            onClick={() => insertForm(index + 1)}
          >
            <HugeiconsIcon icon={RowInsertIcon} strokeWidth={2} aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove form"
            title="Remove form"
            onClick={() => dispatch({ type: "removeForm", index })}
          >
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} aria-hidden />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => insertForm(forms.length)}
      >
        <HugeiconsIcon
          icon={Add01Icon}
          strokeWidth={2}
          data-icon="inline-start"
          aria-hidden
        />
        Add form
      </Button>
    </>
  )
}

/**
 * One example: its radio button choosing it as the example studied, its German
 * sentence and translations, and its pictures, named by the sentence, with a
 * button making new ones; `onPicturesFinished` is called once those of a click
 * are finished.
 */
function ExampleFields({
  example,
  index,
  dispatch,
  onPicturesFinished,
}: {
  example: EditableExample
  index: number
  dispatch: (action: VocabularyEditAction) => void
  onPicturesFinished: () => void
}) {
  const name = `Example ${index + 1}`
  const radioId = useId()
  return (
    <fieldset aria-label={name} className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2">
        <RadioGroupItem id={radioId} value={String(index)} aria-label={name} />
        <Label htmlFor={radioId}>{name}</Label>
      </div>
      <TranslationFields
        german={example.de}
        translation={example.translation}
        nameOf={(language) => `Example in ${language}`}
        onGermanChange={(de) =>
          dispatch({ type: "changeExampleSentence", index, de })
        }
        onTranslationChange={(language, text) =>
          dispatch({ type: "changeExampleTranslation", index, language, text })
        }
      />
      <div className="max-w-md">
        <PictureEditor
          pictures={example.pictures}
          sentence={example.de}
          addLabel="Add example image"
          onToggleFavourite={(pictureId) =>
            dispatch({ type: "toggleFavourite", index, pictureId })
          }
          onPictureReady={(picture, before) =>
            dispatch({ type: "addPicture", index, picture, before })
          }
          onPicturesFinished={onPicturesFinished}
        />
      </div>
    </fieldset>
  )
}
