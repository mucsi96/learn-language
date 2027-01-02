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
import { useLearningPartners } from "@/learning-partners/api"
import { useSourceGroups } from "@/source-groups/api"
import {
  isCollectionPath,
  type AiLanguage,
  type FormatType,
  type LanguageLevel,
  type NewCardIntroduction,
  type SourceChanges,
  type SourceType,
} from "./api"
import { CollectionFolderField } from "./CollectionFolderField"
import { FormatTypeField } from "./FormatTypeField"
import { PdfField } from "./PdfField"

/** The levels a source can have, as the form offers them. */
export const languageLevels: { value: LanguageLevel; label: string }[] = [
  { value: "A1", label: "A1 - Beginner" },
  { value: "A2", label: "A2 - Elementary" },
  { value: "B1", label: "B1 - Intermediate" },
  { value: "B2", label: "B2 - Upper Intermediate" },
  { value: "C1", label: "C1 - Advanced" },
  { value: "C2", label: "C2 - Proficient" },
]

const newCardIntroductions: { value: NewCardIntroduction; label: string }[] = [
  { value: "DIRECT", label: "Start studying immediately" },
  { value: "TABLE", label: "Preview new cards in a table" },
]

const aiLanguages: { value: AiLanguage; label: string }[] = [
  { value: "HUNGARIAN", label: "Hungarian" },
  { value: "ENGLISH", label: "English" },
]

/** How each source type is named, and how its cards are added if that needs explaining. */
const sourceTypes: Record<SourceType, { label: string; content?: string }> = {
  PDF: { label: "PDF Document" },
  IMAGES: {
    label: "Image Collection",
    content:
      "Images will be added from the page view after creating the source.",
  },
  JSON: {
    label: "JSON",
    content:
      "Cards are added by importing a JSON array after creating the source.",
  },
  EBOOK_DICTIONARY: {
    label: "Ebook Dictionary",
    content:
      "Cards are added when you look up words in this book on your e-reader.",
  },
  WORD_TRIAGE: {
    label: "Word Triage",
    content:
      "Cards are added by importing a word list JSON after creating the source.",
  },
  AUDIO_COLLECTION: {
    label: "Audio Collection",
    content:
      "Each numbered story folder contains audio.mp3 and text.txt. Vocabulary is prepared when you open a story.",
  },
}

/**
 * What a new source is made of: its type, with the chosen file of a PDF source
 * or the folder of an audio collection.
 */
export type NewSourceContent =
  | { sourceType: "PDF"; pdf: File }
  | { sourceType: "IMAGES" }
  | { sourceType: "JSON" }
  | { sourceType: "WORD_TRIAGE" }
  | { sourceType: "AUDIO_COLLECTION"; collectionPath: string }

/** The types a new source can have, as the form offers them. */
const newSourceTypes: NewSourceContent["sourceType"][] = [
  "PDF",
  "IMAGES",
  "JSON",
  "WORD_TRIAGE",
  "AUDIO_COLLECTION",
]

/** Whether sources of the type hold vocabulary cards only, as word lists and stories make no others. */
function hasVocabularyOnly(type: SourceType | null): boolean {
  return type === "WORD_TRIAGE" || type === "AUDIO_COLLECTION"
}

/** What the form starts with; unset fields are `null`. */
export type SourceFormValues = {
  name: string
  cardTypes: readonly CardType[]
  languageLevel: LanguageLevel | null
  /** An existing source keeps its type; only a new one can choose. */
  sourceType: SourceType | null
  /** The text of the "Collection folder" field, which is shown for an audio collection. */
  collectionFolder: string
  /** Shown for a PDF or an image collection with vocabulary cards. */
  formatType: FormatType | null
  /** The text of the "Start Page" field, which is shown for a PDF. */
  startPage: string
  /** The text of the "Card Limit" field. */
  cardLimit: string
  /** The text of the "New Card Limit" field. */
  newCardLimit: string
  newCardIntroduction: NewCardIntroduction
  aiLanguage: AiLanguage
  typingPractice: boolean
  /** `null` when no partner is chosen. */
  learningPartnerId: number | null
  /** `null` when no group is chosen. */
  groupId: string | null
}

/**
 * The value of "None" among the learning partners and the groups. The
 * parentheses keep it apart from every identifier: a group may be named "None".
 */
const noChoice = "(none)"

/** The session limit a source is offered with, and shown with when it has none. */
export const defaultLimit = 50

/**
 * A new source's form: empty, with the default limits, studying new cards at
 * once, talking Hungarian.
 */
export const emptySourceForm: SourceFormValues = {
  name: "",
  cardTypes: [],
  languageLevel: null,
  sourceType: null,
  collectionFolder: "",
  formatType: null,
  startPage: "1",
  cardLimit: String(defaultLimit),
  newCardLimit: String(defaultLimit),
  newCardIntroduction: "DIRECT",
  aiLanguage: "HUNGARIAN",
  typingPractice: false,
  learningPartnerId: null,
  groupId: null,
}

/**
 * A source's settings, as both the Add and the Edit dialog show them. The
 * submit button is enabled once every required field is set; `onSubmit`
 * gets the card types in the order they are offered, and the content of a new
 * source; that of an existing one is `null`, as it stays. `status` is shown
 * above the buttons and tells how submitting goes.
 */
export function SourceForm({
  initial,
  submitLabel,
  submitting = false,
  status,
  onSubmit,
}: {
  initial: SourceFormValues
  submitLabel: string
  submitting?: boolean
  status?: React.ReactNode
  onSubmit: (settings: SourceChanges, content: NewSourceContent | null) => void
}) {
  const id = useId()
  const [name, setName] = useState(initial.name)
  const [checkedCardTypes, setCheckedCardTypes] = useState<
    ReadonlySet<CardType>
  >(new Set(initial.cardTypes))
  const [languageLevel, setLanguageLevel] = useState(initial.languageLevel)
  const [sourceType, setSourceType] = useState(initial.sourceType)
  const isNew = initial.sourceType === null
  const offeredSourceTypes =
    initial.sourceType === null ? newSourceTypes : [initial.sourceType]
  const [pdf, setPdf] = useState<File | null>(null)
  const [collectionFolder, setCollectionFolder] = useState(
    initial.collectionFolder
  )
  const [formatType, setFormatType] = useState(initial.formatType)
  const [startPageText, setStartPageText] = useState(initial.startPage)
  const [aiLanguage, setAiLanguage] = useState(initial.aiLanguage)
  const [typingPractice, setTypingPractice] = useState(initial.typingPractice)
  const [cardLimitText, setCardLimitText] = useState(initial.cardLimit)
  const [newCardLimitText, setNewCardLimitText] = useState(initial.newCardLimit)
  const [newCardIntroduction, setNewCardIntroduction] = useState(
    initial.newCardIntroduction
  )
  // The chosen item's value: `noChoice`, a partner's id, or `null` while unset.
  const [learningPartner, setLearningPartner] = useState(
    initial.learningPartnerId === null
      ? null
      : String(initial.learningPartnerId)
  )
  const { data: partners = [] } = useLearningPartners()
  const partnerItems = [
    { value: noChoice, label: "None" },
    ...partners.map((partner) => ({
      value: String(partner.id),
      label: partner.name,
    })),
  ]
  // The chosen item's value: `noChoice`, a group's id, or `null` while unset.
  const [group, setGroup] = useState(initial.groupId)
  const { data: groups = [] } = useSourceGroups()
  const groupItems = [
    { value: noChoice, label: "None" },
    ...groups.map(({ id, name }) => ({ value: id, label: name })),
  ]
  const cardLimit = parsePositive(cardLimitText)
  const newCardLimit = parsePositive(newCardLimitText)
  const isPdf = sourceType === "PDF"
  const isAudioCollection = sourceType === "AUDIO_COLLECTION"
  const hasFixedCardTypes = hasVocabularyOnly(sourceType)
  const content = isNew
    ? newSourceContent(sourceType, pdf, collectionFolder)
    : null
  const hasPages = isPdf || sourceType === "IMAGES"
  const needsFormatType = hasPages && checkedCardTypes.has("VOCABULARY")
  const startPage = isPdf ? parsePositive(startPageText) : undefined

  const complete =
    name !== "" &&
    (!isNew || content !== null) &&
    checkedCardTypes.size > 0 &&
    languageLevel !== null &&
    cardLimit !== "invalid" &&
    newCardLimit !== "invalid" &&
    startPage !== "invalid" &&
    (!needsFormatType || formatType !== null)

  function chooseSourceType(type: SourceType) {
    setSourceType(type)
    if (hasVocabularyOnly(type)) {
      // Stays chosen when the learner changes to another type.
      setCheckedCardTypes(new Set(["VOCABULARY"]))
    }
  }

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
    const settings = {
      name,
      cardTypes: cardTypeOrder.filter((type) => checkedCardTypes.has(type)),
      languageLevel,
      cardLimit,
      newCardLimit,
      newCardIntroduction,
      aiLanguage,
      typingPractice,
      learningPartnerId:
        learningPartner === null || learningPartner === noChoice
          ? null
          : Number(learningPartner),
      groupId: group === noChoice ? null : group,
      ...(hasPages && {
        startPage,
        formatType: needsFormatType ? formatType : null,
      }),
    }
    onSubmit(settings, content)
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
                <Field
                  key={type}
                  orientation="horizontal"
                  data-disabled={hasFixedCardTypes}
                >
                  <Checkbox
                    id={`${id}-${type}`}
                    disabled={hasFixedCardTypes}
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
                <SelectTrigger
                  id={`${id}-level`}
                  aria-describedby={
                    isAudioCollection ? `${id}-level-help` : undefined
                  }
                  className="w-full"
                >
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
              {isAudioCollection && (
                <FieldDescription id={`${id}-level-help`}>
                  Used for AI-generated vocabulary examples.
                </FieldDescription>
              )}
            </Field>
            <FieldSet>
              <FieldLegend variant="label" id={`${id}-type`}>
                Source Type
              </FieldLegend>
              <RadioGroup
                aria-labelledby={`${id}-type`}
                value={sourceType}
                disabled={!isNew}
                onValueChange={(value) => chooseSourceType(value as SourceType)}
              >
                {offeredSourceTypes.map((type) => (
                  <Field
                    key={type}
                    orientation="horizontal"
                    data-disabled={!isNew}
                  >
                    <RadioGroupItem id={`${id}-type-${type}`} value={type} />
                    <FieldLabel htmlFor={`${id}-type-${type}`}>
                      {sourceTypes[type].label}
                    </FieldLabel>
                  </Field>
                ))}
              </RadioGroup>
            </FieldSet>
            {isAudioCollection && (
              <CollectionFolderField
                folder={collectionFolder}
                onFolderChange={isNew ? setCollectionFolder : undefined}
              />
            )}
            {needsFormatType && (
              <FormatTypeField
                value={formatType}
                onValueChange={setFormatType}
              />
            )}
          </FieldGroup>
        </FieldSet>
        {sourceType !== null && (
          <FieldSet>
            <FieldLegend>Content</FieldLegend>
            {isNew && isPdf && <PdfField file={pdf} onFileChange={setPdf} />}
            {isPdf ? (
              <PositiveNumberField
                label="Start Page"
                text={startPageText}
                onTextChange={setStartPageText}
              />
            ) : (
              <FieldDescription>
                {sourceTypes[sourceType].content}
              </FieldDescription>
            )}
          </FieldSet>
        )}
        <FieldSet>
          <FieldLegend>Study Settings</FieldLegend>
          <Field>
            <FieldLabel htmlFor={`${id}-introduction`}>
              New card introduction
            </FieldLabel>
            <Select
              items={newCardIntroductions}
              value={newCardIntroduction}
              onValueChange={(value) => {
                if (value !== null) {
                  setNewCardIntroduction(value)
                }
              }}
            >
              <SelectTrigger
                id={`${id}-introduction`}
                aria-describedby={`${id}-introduction-help`}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {newCardIntroductions.map((introduction) => (
                  <SelectItem
                    key={introduction.value}
                    value={introduction.value}
                  >
                    {introduction.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription id={`${id}-introduction-help`}>
              Choose how learners meet new cards before studying.
            </FieldDescription>
          </Field>
          <PositiveNumberField
            label="Card Limit"
            text={cardLimitText}
            onTextChange={setCardLimitText}
          />
          <PositiveNumberField
            label="New Card Limit"
            text={newCardLimitText}
            onTextChange={setNewCardLimitText}
          />
          <Field>
            <FieldLabel htmlFor={`${id}-learning-partner`}>
              Learning Partner
            </FieldLabel>
            <Select
              items={partnerItems}
              value={learningPartner}
              onValueChange={setLearningPartner}
            >
              <SelectTrigger id={`${id}-learning-partner`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {partnerItems.map((partner) => (
                  <SelectItem key={partner.value} value={partner.value}>
                    {partner.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-group`}>Group</FieldLabel>
            <Select items={groupItems} value={group} onValueChange={setGroup}>
              <SelectTrigger id={`${id}-group`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {groupItems.map((group) => (
                  <SelectItem key={group.value} value={group.value}>
                    {group.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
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
      {status}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!complete || submitting}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}

/**
 * The content of a new source, or `null` while it is not complete. A PDF or a
 * folder given before another type was chosen is no part of it.
 */
function newSourceContent(
  sourceType: SourceType | null,
  pdf: File | null,
  collectionFolder: string
): NewSourceContent | null {
  switch (sourceType) {
    case "PDF":
      return pdf && { sourceType, pdf }
    case "IMAGES":
    case "JSON":
    case "WORD_TRIAGE":
      return { sourceType }
    case "AUDIO_COLLECTION":
      return isCollectionPath(collectionFolder)
        ? { sourceType, collectionPath: collectionFolder }
        : null
    default:
      return null
  }
}

/** A field for a whole number of at least 1, which may be left empty. */
function PositiveNumberField({
  label,
  text,
  onTextChange,
}: {
  label: string
  text: string
  onTextChange: (text: string) => void
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="number"
        min={1}
        step={1}
        inputMode="numeric"
        value={text}
        aria-invalid={parsePositive(text) === "invalid" || undefined}
        onChange={(event) => onTextChange(event.target.value)}
      />
    </Field>
  )
}

/**
 * The number a `PositiveNumberField` holds: `null` when empty, the number when
 * it is a whole number of at least 1, and `"invalid"` otherwise.
 */
function parsePositive(text: string): number | null | "invalid" {
  if (text.trim() === "") {
    return null
  }
  const number = Number(text)
  return Number.isInteger(number) && number >= 1 ? number : "invalid"
}
