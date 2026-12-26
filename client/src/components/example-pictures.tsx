import { useState } from "react"
import { cn } from "@/lib/utils"

/**
 * The pictures of an example as a grid of squares, each named `name` for
 * assistive technology (a sentence of the example).
 */
export function ExamplePictures({
  pictureIds,
  name,
}: {
  pictureIds: string[]
  name: string
}) {
  if (pictureIds.length === 0) return null

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {pictureIds.map((id) => (
        <ExamplePicture
          key={id}
          id={id}
          name={name}
          className="aspect-square rounded-lg"
        />
      ))}
    </div>
  )
}

/**
 * One picture of an example, named `name`, with a placeholder in its place
 * until it is loaded. It fills its box, whose size and shape `className` gives,
 * and is cut off at the box's edges.
 */
export function ExamplePicture({
  id,
  name,
  className,
}: {
  id: string
  name: string
  className: string
}) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-muted" />}
      <img
        src={`/api/images/${id}`}
        alt={name}
        onLoad={() => setLoaded(true)}
        className={cn(
          "absolute inset-0 size-full object-cover transition-opacity",
          !loaded && "opacity-0"
        )}
      />
    </div>
  )
}
