import { useState } from "react"
import { cn } from "@/lib/utils"

/**
 * The pictures of an example, each named `name` for assistive technology (a
 * sentence of the example), with a placeholder in its place until it is
 * loaded.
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
        <ExamplePicture key={id} id={id} name={name} />
      ))}
    </div>
  )
}

function ExamplePicture({ id, name }: { id: string; name: string }) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
      {!loaded && <div className="absolute inset-0 animate-pulse bg-muted" />}
      <img
        src={`/api/images/${id}`}
        alt={name}
        onLoad={() => setLoaded(true)}
        className={cn(
          "size-full object-cover transition-opacity",
          !loaded && "opacity-0"
        )}
      />
    </div>
  )
}
