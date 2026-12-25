import { useId } from "react"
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
import { genderNames, wordTypeNames } from "@/study/vocabulary"
import type {
  EditableExample,
  EditableVocabularyCard,
  Translations,
} from "./api"

const wordTypeItems = Object.entries(wordTypeNames).map(([value, label]) => ({
  value: value as WordType,
  label,
}))

const genderItems = Object.entries(genderNames).map(([value, label]) => ({
  value: value as Gender,
  label,
}))

/**
 * A vocabulary card's fields: its German word and translations, word type and,
 * for a noun, gender, its forms, and its examples with the one it shows while
 * studying and their pictures.
 */
export function VocabularyEditor({ card }: { card: EditableVocabularyCard }) {
  const chosen = card.examples.findIndex((example) => example.isSelected)

  return (
    <div className="flex flex-col gap-8">
      <TranslationFields
        german={card.word}
        translation={card.translation}
        nameOf={(language) => `${language} translation`}
      />
      <div className="flex flex-wrap gap-4">
        <ChoiceField
          label="Type"
          name="Word type"
          items={wordTypeItems}
          value={card.wordType ?? null}
        />
        {card.wordType === "NOUN" && (
          <ChoiceField
            label="Gender"
            name="Gender"
            items={genderItems}
            value={card.gender ?? null}
          />
        )}
      </div>
      <Section title="Forms">
        {card.forms.map((form, index) => (
          <Input key={index} aria-label="Form" value={form} readOnly />
        ))}
      </Section>
      <Section title="Examples">
        <RadioGroup
          aria-label="Chosen example"
          value={chosen >= 0 ? String(chosen) : null}
          disabled
          className="gap-6"
        >
          {card.examples.map((example, index) => (
            <ExampleFields key={index} example={example} index={index} />
          ))}
        </RadioGroup>
      </Section>
    </div>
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
}: {
  german: string
  translation: Translations
  nameOf: (language: Language) => string
}) {
  const texts: [Language, string | undefined][] = [
    ["German", german],
    ["Hungarian", translation.hu],
    ["Swiss German", translation.ch],
    ["English", translation.en],
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {texts.map(([language, text]) => (
        <TextField
          key={language}
          label={language}
          name={nameOf(language)}
          value={text ?? ""}
        />
      ))}
    </div>
  )
}

function TextField({
  label,
  name,
  value,
}: {
  label: string
  name: string
  value: string
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} aria-label={name} value={value} readOnly />
    </Field>
  )
}

function ChoiceField<T extends string>({
  label,
  name,
  items,
  value,
}: {
  label: string
  name: string
  items: { value: T; label: string }[]
  value: T | null
}) {
  const id = useId()
  return (
    <Field className="w-auto">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={value} disabled>
        <SelectTrigger id={id} aria-label={name} className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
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
}: {
  example: EditableExample
  index: number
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
      />
      <div className="max-w-md">
        <ExamplePictures pictureIds={example.pictureIds} name={example.de} />
      </div>
    </fieldset>
  )
}
