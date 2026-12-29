import { StarIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { ExamplePicture } from "@/components/example-pictures"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { EditablePicture } from "./api"

/**
 * The pictures of an example as a grid of squares, each named `name` for
 * assistive technology (the example's German sentence). Below each are the
 * name of the model that made it, if remembered, and a star button that marks
 * it as a favourite or takes the mark away.
 */
export function PictureEditor({
  pictures,
  name,
  onToggleFavourite,
}: {
  pictures: EditablePicture[]
  name: string
  onToggleFavourite: (id: string) => void
}) {
  if (pictures.length === 0) return null

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {pictures.map(({ id, isFavorite, model }) => (
        <figure key={id} className="flex min-w-0 flex-col gap-1.5">
          <ExamplePicture
            id={id}
            name={name}
            className="aspect-square rounded-lg"
          />
          <figcaption className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
            <span className="min-w-0 wrap-break-word">{model}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle favorite"
              title="Toggle favorite"
              aria-pressed={isFavorite}
              onClick={() => onToggleFavourite(id)}
              className="size-11"
            >
              <HugeiconsIcon
                icon={StarIcon}
                strokeWidth={2}
                aria-hidden
                className={cn(
                  "size-5",
                  isFavorite && "fill-current text-primary"
                )}
              />
            </Button>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
