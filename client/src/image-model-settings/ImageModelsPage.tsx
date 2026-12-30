import { useId, useState } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  useImageLimits,
  useSaveImageLimit,
  type ImageLimits,
} from "@/image-limits/api"
import { pageTitle } from "@/lib/title"
import { useImageModels, useSaveImageCount, type ImageModel } from "./api"

/** The settings page that chooses how many images each image model makes per example, and limits how fast and how many. */
export function ImageModelsPage() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Image Model Settings")}</title>
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Image Models
      </h1>
      <ImageSettings />
    </section>
  )
}

/** The image counts and limits, once both are known: until then nothing may look disabled or unlimited. */
function ImageSettings() {
  const { models, isPending: countsPending } = useImageModels()
  const { limits, isPending: limitsPending } = useImageLimits()

  if (countsPending || limitsPending) {
    return (
      <Spinner
        aria-label="Loading image models"
        className="size-6 self-center"
      />
    )
  }
  // The failure is reported as a notification; an unread count or limit is not 0.
  if (!models || !limits) return null

  return (
    <>
      <ImageCounts models={models} />
      <RateLimits limits={limits} />
    </>
  )
}

/** A row per model with the number field of its count. */
function ImageCounts({ models }: { models: ImageModel[] }) {
  const saveCount = useSaveImageCount()
  return (
    <Table aria-label="Image model settings">
      <TableHeader>
        <TableRow>
          <TableHead>Model</TableHead>
          <TableHead>Images per card</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {models.map(({ name, label, imageCount }) => (
          <TableRow key={name}>
            <TableHead scope="row">{label}</TableHead>
            <TableCell>
              <div className="w-24">
                <NumberField
                  name={`Image count for ${label}`}
                  value={imageCount}
                  onSave={(imageCount) =>
                    saveCount.mutate({ model: name, imageCount })
                  }
                />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Every limit in the order to show them: its visible label, and the longer name that says what it limits. */
const limitFields = [
  {
    limit: "perMinute",
    label: "Requests per minute",
    name: "Image rate limit per minute",
  },
  {
    limit: "maxConcurrent",
    label: "Max concurrent requests",
    name: "Image max concurrent requests",
  },
  {
    limit: "daily",
    label: "Daily limit (0 = no limit)",
    name: "Image daily limit",
  },
] as const

/** The number fields of the limits that hold for the pictures of all models together. */
function RateLimits({ limits }: { limits: ImageLimits }) {
  const saveLimit = useSaveImageLimit()
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2
        id={id}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        Rate Limit
      </h2>
      <div className="grid items-end gap-4 sm:grid-cols-3">
        {limitFields.map(({ limit, label, name }) => (
          <Field key={limit}>
            <FieldLabel htmlFor={`${id}-${limit}`}>{label}</FieldLabel>
            <NumberField
              id={`${id}-${limit}`}
              name={name}
              value={limits[limit]}
              onSave={(value) => saveLimit.mutate({ limit, value })}
            />
          </Field>
        ))}
      </div>
    </section>
  )
}

/**
 * A field for a whole number of at least 0, named `name` for assistive
 * technology. A finished entry is saved without its decimals if it changes
 * `value`; an empty or negative one is dropped, and the field shows `value` again.
 */
function NumberField({
  id,
  name,
  value,
  onSave,
}: {
  id?: string
  name: string
  value: number
  onSave: (value: number) => void
}) {
  // What is being typed, until it is finished.
  const [draft, setDraft] = useState<string | null>(null)

  const finishEntry = (entered: number) => {
    setDraft(null)
    // An empty or unreadable entry is NaN, which is not at least 0 either.
    if (!(entered >= 0)) return
    const wholeNumber = Math.trunc(entered)
    if (wholeNumber !== value) onSave(wholeNumber)
  }

  return (
    <Input
      ref={onFinishedEntry(finishEntry)}
      id={id}
      type="number"
      min={0}
      inputMode="numeric"
      aria-label={name}
      value={draft ?? String(value)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => setDraft(null)}
    />
  )
}

/**
 * A ref that listens to a number field's own `change` event, which the browser
 * fires when an entry is finished: on leaving the field, on Enter and on each
 * step. React's `onChange` fires on every keystroke instead.
 */
function onFinishedEntry(listener: (entered: number) => void) {
  return (field: HTMLInputElement) => {
    const listen = () => listener(field.valueAsNumber)
    field.addEventListener("change", listen)
    return () => field.removeEventListener("change", listen)
  }
}
