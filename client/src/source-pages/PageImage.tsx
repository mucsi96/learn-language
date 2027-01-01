import { cn } from "cn"
import type { PageImageFile } from "./api"
import { wholePicture, type Area, type PlacedArea } from "./areas"
import { PageAreas } from "./PageAreas"
import { useAreaDrag } from "./useAreaDrag"
import type { ShownRequest } from "./useSourceWords"

/**
 * The picture of the page `page`, as wide as the page and in its own proportions.
 * Until it `isLoaded` nothing of it is shown, not even the space it takes. It
 * outlines the areas `remembered` on it, and those of the source's `selected` and
 * `confirmed` areas that are on this picture. With `offersSelecting` the learner can
 * drag further areas over it.
 */
export function PageImage({
  page,
  image,
  remembered,
  selected,
  confirmed,
  offersSelecting,
  onSelect,
  onRemove,
  isLoaded,
  onLoad,
  onError,
}: {
  page: number
  image: PageImageFile
  remembered: Area[]
  selected: PlacedArea[]
  confirmed: ShownRequest[]
  offersSelecting: boolean
  onSelect: (area: PlacedArea) => void
  onRemove: (area: PlacedArea) => void
  isLoaded: boolean
  onLoad: () => void
  onError: () => void
}) {
  const place = { page, imageId: image.id }
  const { dragged, handlers } = useAreaDrag(wholePicture, (edges) =>
    onSelect({ ...place, edges, texts: [] })
  )
  return (
    <section aria-label="Page content" hidden={!isLoaded} className="relative">
      <img
        src={`/api/page-images/${image.id}`}
        alt={image.fileName}
        onLoad={onLoad}
        onError={onError}
        className={cn(
          "block h-auto w-full",
          offersSelecting && "cursor-crosshair select-none"
        )}
        {...(offersSelecting && {
          ...handlers,
          // Otherwise the browser drags the picture along.
          draggable: false,
        })}
      />
      <PageAreas
        page={{ ...place, ...wholePicture }}
        remembered={remembered}
        confirmed={confirmed}
        selected={selected}
        dragged={dragged}
        onRemove={onRemove}
      />
    </section>
  )
}
