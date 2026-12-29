import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  genders,
  languages,
  useOfferedVoices,
  type Gender,
  type Language,
  type NewVoice,
  type OfferedVoice,
  type VoiceModel,
} from "./api"

/** Asks for a voice and its details, and closes as soon as the learner adds it. */
export function AddVoiceDialog({
  open,
  onClose,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  onAdd: (voice: NewVoice) => void
}) {
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Voice Configuration</DialogTitle>
        </DialogHeader>
        {/* Rendered only while open, so every opening starts without a voice. */}
        <AddVoiceForm
          onAdd={(voice) => {
            onAdd(voice)
            onClose()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

/** The chosen voice and everything asked about it; `null` is not chosen yet. */
type Details = {
  voice: OfferedVoice
  gender: Gender | null
  language: Language | null
  /** The name of the voice model. */
  model: string
  displayName: string
  isEnabled: boolean
}

/** Those of the models that can read with `voice`; the first is the default. */
function modelsFor(voice: OfferedVoice, models: VoiceModel[]): VoiceModel[] {
  return models.filter(({ provider }) => provider === voice.provider)
}

/** What the details are when `voice` has just been chosen. */
function startingDetails(voice: OfferedVoice, models: VoiceModel[]): Details {
  return {
    voice,
    gender: null,
    language: voice.languages.length === 1 ? voice.languages[0] : null,
    model: modelsFor(voice, models)[0].name,
    displayName: voice.name,
    isEnabled: true,
  }
}

/** The voice to add, or `null` while a required detail is missing. */
function newVoice({
  voice,
  gender,
  language,
  ...others
}: Details): NewVoice | null {
  return gender && language
    ? { voiceId: voice.voiceId, gender, language, ...others }
    : null
}

function AddVoiceForm({ onAdd }: { onAdd: (voice: NewVoice) => void }) {
  const { data: offer, isPending } = useOfferedVoices()
  const [details, setDetails] = useState<Details | null>(null)
  const complete = details && newVoice(details)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (complete) onAdd(complete)
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-6">
      <FieldGroup className="-mx-1 min-h-0 overflow-y-auto px-1">
        <ChoiceField
          label="Voice"
          placeholder={voicePlaceholder(offer !== undefined, isPending)}
          disabled={!offer}
          options={(offer?.voices ?? []).map((voice) => ({
            value: voice.voiceId,
            label: voice.name,
            note: voiceNote(voice),
          }))}
          value={details?.voice.voiceId ?? null}
          onChoose={(voiceId) => {
            const voice = offer?.voices.find(
              (voice) => voice.voiceId === voiceId
            )
            if (offer && voice) {
              setDetails(startingDetails(voice, offer.models))
            }
          }}
        />
        {offer && details && (
          <DetailFields
            details={details}
            models={modelsFor(details.voice, offer.models)}
            onChange={(changes) => setDetails({ ...details, ...changes })}
          />
        )}
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!complete}>
          Add
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Everything asked about the chosen voice. */
function DetailFields({
  details,
  models,
  onChange,
}: {
  details: Details
  /** Those the chosen voice can be read by. */
  models: VoiceModel[]
  onChange: (changes: Partial<Details>) => void
}) {
  const id = useId()
  return (
    <>
      <ChoiceField
        label="Voice gender"
        placeholder="Not chosen"
        options={genders}
        value={details.gender}
        onChoose={(gender) => onChange({ gender })}
      />
      <ChoiceField
        label="Language"
        placeholder="Not chosen"
        options={languages.filter(({ value }) =>
          details.voice.languages.includes(value)
        )}
        value={details.language}
        onChoose={(language) => onChange({ language })}
      />
      <ChoiceField
        label="Model"
        options={models.map(({ name, label }, index) => ({
          value: name,
          label,
          note: index === 0 && models.length > 1 ? "(default)" : undefined,
        }))}
        value={details.model}
        onChoose={(model) => onChange({ model })}
      />
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>Display Name (optional)</FieldLabel>
        <Input
          id={`${id}-name`}
          value={details.displayName}
          maxLength={255}
          onChange={(event) => onChange({ displayName: event.target.value })}
        />
      </Field>
      <Field orientation="horizontal">
        <Switch
          id={`${id}-enabled`}
          checked={details.isEnabled}
          onCheckedChange={(isEnabled) => onChange({ isEnabled })}
        />
        <FieldLabel htmlFor={`${id}-enabled`}>Enabled</FieldLabel>
      </Field>
    </>
  )
}

/** A labelled choice of one option. An option's note shows only in the list. */
function ChoiceField<Value extends string>({
  label,
  placeholder,
  options,
  value,
  disabled,
  onChoose,
}: {
  label: string
  placeholder?: string
  options: { value: Value; label: string; note?: string }[]
  value: Value | null
  disabled?: boolean
  onChoose: (value: Value) => void
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={options}
        value={value}
        disabled={disabled}
        onValueChange={(chosen) => {
          if (chosen !== null) onChoose(chosen)
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map(({ value, label, note }) => (
            <SelectItem key={value} value={value}>
              <span>
                {label}
                {note && <span className="text-muted-foreground"> {note}</span>}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/** What "Voice" shows while none is chosen. */
function voicePlaceholder(isLoaded: boolean, isPending: boolean): string {
  if (isPending) return "Loading voices"
  return isLoaded ? "Select a voice" : "Voices could not be loaded"
}

/** The kind of voice, when it is worth telling, and the languages it speaks. */
function voiceNote({ category, languages: spoken }: OfferedVoice): string {
  const names = languages
    .filter(({ value }) => spoken.includes(value))
    .map(({ label }) => label)
  return [categoryNote(category), `(${names.join(", ")})`]
    .filter(Boolean)
    .join(" ")
}

/** Voices ElevenLabs provides are "default", those the learner had cloned "favorite". */
function categoryNote(category: string | null): string | null {
  if (category === "premade") return "default"
  if (category === "cloned") return "favorite"
  return null
}
