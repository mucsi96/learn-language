import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DialogClose, DialogFooter } from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cardTypeOrder, cardTypes, type CardType } from "@/cards/card-import"
import type { AiLanguage, LanguageLevel, NewSource } from "./api"

const languageLevels: { value: LanguageLevel; label: string }[] = [
  { value: "A1", label: "A1 - Beginner" },
  { value: "A2", label: "A2 - Elementary" },
  { value: "B1", label: "B1 - Intermediate" },
  { value: "B2", label: "B2 - Upper Intermediate" },
  { value: "C1", label: "C1 - Advanced" },
  { value: "C2", label: "C2 - Proficient" },
]

const aiLanguages: { value: AiLanguage; label: string }[] = [
  { value: "HUNGARIAN", label: "Hungarian" },
  { value: "ENGLISH", label: "English" },
]

/** What the form starts with; unset fields are `null`. */
export type SourceFormValues = {
  name: string
  cardTypes: readonly CardType[]
  languageLevel: LanguageLevel | null
  sourceType: "JSON" | null
  aiLanguage: AiLanguage
  typingPractice: boolean
}

/** A new source's form: empty, talking Hungarian. */
export const emptySourceForm: SourceFormValues = {
  name: "",
  cardTypes: [],
  languageLevel: null,
  sourceType: null,
  aiLanguage: "HUNGARIAN",
  typingPractice: false,
}

/**
 * A source's settings, as both the Add and the Edit dialog show them. The
 * submit button is enabled once every required field is set; `onSubmit`
 * gets the card types in the order they are offered.
 */
export function SourceForm({
  initial,
  sourceTypeFixed = false,
  submitLabel,
  submitting = false,
  onSubmit,
}: {
  initial: SourceFormValues
  /** Shows the source type without letting it change. */
  sourceTypeFixed?: boolean
  submitLabel: string
  submitting?: boolean
  onSubmit: (source: NewSource) => void
}) {
  const id = useId()
  const [name, setName] = useState(initial.name)
  const [checkedCardTypes, setCheckedCardTypes] = useState<
    ReadonlySet<CardType>
  >(new Set(initial.cardTypes))
  const [languageLevel, setLanguageLevel] = useState(initial.languageLevel)
  const [sourceType, setSourceType] = useState(initial.sourceType)
  const [aiLanguage, setAiLanguage] = useState(initial.aiLanguage)
  const [typingPractice, setTypingPractice] = useState(initial.typingPractice)

  const complete =
    name !== "" &&
    sourceType !== null &&
    checkedCardTypes.size > 0 &&
    languageLevel !== null

  function setCardType(type: CardType, checked: boolean) {
    setCheckedCardTypes((types) => {
      const next = new Set(types)
      if (checked) {
        next.add(type)
      } else {
        next.delete(type)
      }
      return next
    })
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!complete) {
      return
    }
    onSubmit({
      name,
      sourceType,
      cardTypes: cardTypeOrder.filter((type) => checkedCardTypes.has(type)),
      languageLevel,
      aiLanguage,
      typingPractice,
    })
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-6">
      <FieldGroup className="-mx-1 min-h-0 overflow-y-auto px-1">
        <FieldSet>
          <FieldLegend>General</FieldLegend>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
            <Input
              id={`${id}-name`}
              value={name}
              maxLength={255}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Classification</FieldLegend>
          <FieldGroup className="gap-6">
            <FieldSet>
              <FieldLegend variant="label">Card Types</FieldLegend>
              {cardTypeOrder.map((type) => (
                <Field key={type} orientation="horizontal">
                  <Checkbox
                    id={`${id}-${type}`}
                    checked={checkedCardTypes.has(type)}
                    onCheckedChange={(checked) => setCardType(type, checked)}
                  />
                  <FieldLabel htmlFor={`${id}-${type}`}>
                    {cardTypes[type].label}
                  </FieldLabel>
                </Field>
              ))}
            </FieldSet>
            <Field>
              <FieldLabel htmlFor={`${id}-level`}>Language Level</FieldLabel>
              <Select
                items={languageLevels}
                value={languageLevel}
                onValueChange={setLanguageLevel}
              >
                <SelectTrigger id={`${id}-level`} className="w-full">
                  <SelectValue placeholder="Select a level" />
                </SelectTrigger>
                <SelectContent>
                  {languageLevels.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <FieldSet>
              <FieldLegend variant="label" id={`${id}-type`}>
                Source Type
              </FieldLegend>
              <RadioGroup
                aria-labelledby={`${id}-type`}
                value={sourceType}
                disabled={sourceTypeFixed}
                onValueChange={(value) => setSourceType(value as "JSON")}
              >
                <Field orientation="horizontal" data-disabled={sourceTypeFixed}>
                  <RadioGroupItem id={`${id}-json`} value="JSON" />
                  <FieldLabel htmlFor={`${id}-json`}>JSON</FieldLabel>
                </Field>
              </RadioGroup>
            </FieldSet>
          </FieldGroup>
        </FieldSet>
        {sourceType === "JSON" && (
          <FieldSet>
            <FieldLegend>Content</FieldLegend>
            <FieldDescription>
              Cards are added by importing a JSON array after creating the
              source.
            </FieldDescription>
          </FieldSet>
        )}
        <FieldSet>
          <FieldLegend>Study Settings</FieldLegend>
          <Field>
            <FieldLabel htmlFor={`${id}-ai-language`}>
              AI Interaction Language
            </FieldLabel>
            <Select
              items={aiLanguages}
              value={aiLanguage}
              onValueChange={(value) => {
                if (value !== null) {
                  setAiLanguage(value)
                }
              }}
            >
              <SelectTrigger id={`${id}-ai-language`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {aiLanguages.map((language) => (
                  <SelectItem key={language.value} value={language.value}>
                    {language.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {sourceType === "JSON" && (
            <Field orientation="horizontal">
              <Checkbox
                id={`${id}-typing`}
                checked={typingPractice}
                onCheckedChange={setTypingPractice}
              />
              <FieldLabel htmlFor={`${id}-typing`}>
                Practice typing the answer
              </FieldLabel>
            </Field>
          )}
        </FieldSet>
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!complete || submitting}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}
