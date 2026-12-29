import { ExamplePicture } from "@/components/example-pictures"
import type { EditablePicture } from "./api"

/**
 * The pictures of an example as a grid of squares, each named `name` for
 * assistive technology (the example's German sentence), with the name of the
 * model that made it, if remembered, below.
 */
export function PictureEditor({
  pictures,
  name,
}: {
  pictures: EditablePicture[]
  name: string
}) {
  if (pictures.length === 0) return null

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {pictures.map(({ id, model }) => (
        <figure key={id} className="flex min-w-0 flex-col gap-1.5">
          <ExamplePicture
            id={id}
            name={name}
            className="aspect-square rounded-lg"
          />
          {model && (
            <figcaption className="text-sm wrap-break-word text-muted-foreground">
              {model}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
}
