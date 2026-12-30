import { ImageAdd01Icon, StarIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { ExamplePicture } from "@/components/example-pictures"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useDailyImageLimit } from "@/image-limits/api"
import { cn } from "@/lib/utils"
import type { EditablePicture } from "./api"
import { ImageContextDialog } from "./ImageContextDialog"
import {
  isToCome,
  usePictureMaking,
  type PictureToCome,
} from "./picture-making"
import { addPicture } from "./pictures"

/**
 * The pictures of an example and, below them, the button `addLabel`, which
 * makes new ones for the example's German `sentence`, and one that makes them
 * for what the learner describes instead. `onPictureReady` gets each
 * as soon as it is ready, to be added to `pictures` before those of the click
 * that `before` identifies; until then a placeholder is shown in its place.
 * `onPicturesFinished` is called once all of the click are finished, unless none
 * could be made. Once the daily limit is reached, the buttons are unavailable
 * and a text below them says why.
 */
export function PictureEditor({
  pictures,
  sentence,
  addLabel,
  onToggleFavourite,
  onPictureReady,
  onPicturesFinished,
}: {
  pictures: EditablePicture[]
  sentence: string
  addLabel: string
  onToggleFavourite: (id: string) => void
  onPictureReady: (picture: EditablePicture, before: string[]) => void
  onPicturesFinished?: () => void
}) {
  const making = usePictureMaking({
    sentence,
    pictures,
    onReady: onPictureReady,
    onFinished: onPicturesFinished,
  })
  const reached = useDailyImageLimit()
  const unavailable = making.busy || reached !== undefined
  const shown = making.slots.reduce<(EditablePicture | PictureToCome)[]>(
    (shown, slot) => addPicture(shown, slot, slot.before),
    pictures
  )

  return (
    <div className="flex flex-col gap-3">
      <PictureGrid
        pictures={shown}
        name={sentence}
        onToggleFavourite={onToggleFavourite}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => making.start()}
          disabled={unavailable}
        >
          <HugeiconsIcon
            icon={ImageAdd01Icon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {addLabel}
        </Button>
        <ImageContextDialog disabled={unavailable} onGenerate={making.start} />
      </div>
      {reached && (
        <p className="text-sm text-muted-foreground">
          Daily image limit reached ({reached.imageCalls}/{reached.limit})
        </p>
      )}
    </div>
  )
}

/**
 * Pictures as a grid of squares, each named `name` for assistive technology
 * (the example's German sentence). Below each are the name of the model that
 * made it, if remembered, and a star button that marks it as a favourite or
 * takes the mark away. A picture still being made is a placeholder with the
 * model's name.
 */
function PictureGrid({
  pictures,
  name,
  onToggleFavourite,
}: {
  pictures: (EditablePicture | PictureToCome)[]
  name: string
  onToggleFavourite: (id: string) => void
}) {
  if (pictures.length === 0) return null

  return (
    <div className="grid max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
      {pictures.map((picture) => (
        <figure key={picture.id} className="flex min-w-0 flex-col gap-1.5">
          {isToCome(picture) ? (
            <div className="flex aspect-square items-center justify-center rounded-lg bg-muted">
              <Spinner aria-label="Making picture" className="size-6" />
            </div>
          ) : (
            <ExamplePicture
              id={picture.id}
              name={name}
              className="aspect-square rounded-lg"
            />
          )}
          <figcaption className="flex min-h-11 items-center justify-between gap-2 text-sm text-muted-foreground">
            <span className="min-w-0 wrap-break-word">{picture.model}</span>
            {!isToCome(picture) && (
              <FavouriteButton
                isFavourite={picture.isFavorite}
                onToggle={() => onToggleFavourite(picture.id)}
              />
            )}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

function FavouriteButton({
  isFavourite,
  onToggle,
}: {
  isFavourite: boolean
  onToggle: () => void
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle favorite"
      title="Toggle favorite"
      aria-pressed={isFavourite}
      onClick={onToggle}
      className="size-11"
    >
      <HugeiconsIcon
        icon={StarIcon}
        strokeWidth={2}
        aria-hidden
        className={cn("size-5", isFavourite && "fill-current text-primary")}
      />
    </Button>
  )
}
