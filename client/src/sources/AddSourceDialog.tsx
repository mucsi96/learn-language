import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { useCreateSource, type AiLanguage, type LanguageLevel } from "./api"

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

export function AddSourceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Source</DialogTitle>
        </DialogHeader>
        {/* Rendered only while open, so every opening starts with an empty form. */}
        <AddSourceForm onCreated={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function AddSourceForm({ onCreated }: { onCreated: () => void }) {
  const id = useId()
  const [name, setName] = useState("")
  const [checkedCardTypes, setCheckedCardTypes] = useState<
    ReadonlySet<CardType>
  >(new Set())
  const [languageLevel, setLanguageLevel] = useState<LanguageLevel | null>(null)
  const [sourceType, setSourceType] = useState<"JSON" | null>(null)
  const [aiLanguage, setAiLanguage] = useState<AiLanguage>("HUNGARIAN")
  const [typingPractice, setTypingPractice] = useState(false)
  const createSource = useCreateSource()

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

  function create(event: React.FormEvent) {
    event.preventDefault()
    if (!complete) {
      return
    }
    createSource.mutate(
      {
        name,
        sourceType,
        cardTypes: cardTypeOrder.filter((type) => checkedCardTypes.has(type)),
        languageLevel,
        aiLanguage,
        typingPractice,
      },
      { onSuccess: onCreated }
    )
  }

  return (
    <form onSubmit={create} className="flex min-h-0 flex-col gap-6">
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
                onValueChange={(value) => setSourceType(value as "JSON")}
              >
                <Field orientation="horizontal">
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
        <Button type="submit" disabled={!complete || createSource.isPending}>
          Create
        </Button>
      </DialogFooter>
    </form>
  )
}
