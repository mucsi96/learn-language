import { useState } from "react"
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
import { pageTitle } from "@/lib/title"
import { useImageModels, useSaveImageCount, type ImageModel } from "./api"

/** The settings page that chooses how many images each image model makes per example. */
export function ImageModelsPage() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Image Model Settings")}</title>
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Image Models
      </h1>
      <ImageCounts />
    </section>
  )
}

/** A row per model with the number field of its count, which is saved once it is entered. */
function ImageCounts() {
  const { models, isPending } = useImageModels()
  const saveCount = useSaveImageCount()
  // What is being typed, until it is finished; every other field shows its model's count.
  const [draft, setDraft] = useState<{ model: string; text: string } | null>(
    null
  )

  if (isPending) {
    return (
      <Spinner
        aria-label="Loading image models"
        className="size-6 self-center"
      />
    )
  }
  // The failure is reported as a notification; an unread count is not 0.
  if (!models) return null

  const finishEntry = ({ name, imageCount }: ImageModel, entered: number) => {
    setDraft(null)
    // An empty or unreadable entry is NaN, which is not at least 0 either.
    if (!(entered >= 0)) return
    const wholeCount = Math.trunc(entered)
    if (wholeCount !== imageCount) {
      saveCount.mutate({ model: name, imageCount: wholeCount })
    }
  }

  return (
    <Table aria-label="Image model settings">
      <TableHeader>
        <TableRow>
          <TableHead>Model</TableHead>
          <TableHead>Images per card</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {models.map((model) => (
          <TableRow key={model.name}>
            <TableHead scope="row">{model.label}</TableHead>
            <TableCell>
              <Input
                ref={onFinishedEntry((entered) => finishEntry(model, entered))}
                type="number"
                min={0}
                inputMode="numeric"
                aria-label={`Image count for ${model.label}`}
                className="w-24"
                value={
                  draft?.model === model.name
                    ? draft.text
                    : String(model.imageCount)
                }
                onChange={(event) =>
                  setDraft({ model: model.name, text: event.target.value })
                }
                onBlur={() => setDraft(null)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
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
