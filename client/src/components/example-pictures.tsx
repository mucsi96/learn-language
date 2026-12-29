import { useState } from "react"
import { cn } from "@/lib/utils"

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
