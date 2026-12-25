import { useId, useReducer } from "react"
import { ExamplePictures } from "@/components/example-pictures"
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
import {
  useUpdateCard,
  type EditableExample,
  type EditableVocabularyCard,
  type Translations,
} from "./api"
import { CardHeader } from "./CardHeader"
import {
  startEditing,
  vocabularyEditReducer,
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
 * with the one it shows while studying and their pictures. The changes stay
 * here until "Update" saves them; `kind` is the heading, from the saved card.
 */
export function VocabularyEditor({
  card,
  kind,
}: {
  card: EditableVocabularyCard
  kind: string
}) {
  const [{ draft, saveable }, dispatch] = useReducer(
    vocabularyEditReducer,
    card,
    startEditing
  )
  const update = useUpdateCard(card.sourceId, card.id)
  const chosen = draft.examples.findIndex((example) => example.isSelected)

  return (
    <>
      <CardHeader
        kind={kind}
        onUpdate={() => update.mutate(saveable)}
        updating={update.isPending}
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
          {draft.forms.map((form, index) => (
            <Input key={index} aria-label="Form" value={form} readOnly />
          ))}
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

function TextField({
  label,
  name,
  value,
  onChange,
}: {
  label: string
  name: string
  value: string
  onChange: (text: string) => void
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-label={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0"
      />
    </Field>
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

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2
        id={headingId}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

/**
 * One example: its radio button choosing it as the example studied, its German
 * sentence and translations, and its pictures, named by the sentence.
 */
function ExampleFields({
  example,
  index,
  dispatch,
}: {
  example: EditableExample
  index: number
  dispatch: (action: VocabularyEditAction) => void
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
        <ExamplePictures pictureIds={example.pictureIds} name={example.de} />
      </div>
    </fieldset>
  )
}
