import { NumberField } from "@/components/number-field"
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
import { useLimits } from "@/usage-limits/api"
import { RateLimits } from "@/usage-limits/RateLimits"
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
  const { limits, isPending: limitsPending } = useLimits("image")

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
      <RateLimits kind="image" limits={limits} />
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
