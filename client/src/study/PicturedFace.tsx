import type { ReactNode } from "react"
import { ExamplePicture } from "@/components/example-pictures"

/**
 * The face of a card with pictures, each named `name`, and its text,
 * `children`. On phones the pictures are above the text, side by side: they
 * take the height the text leaves, keep a minimum, and scroll with the text in
 * the flashcard. From tablets up they are beside the text, one below the other
 * over the flashcard's whole height, and only the text scrolls. Without
 * pictures their place stays empty, so the text is always in the same place.
 */
export function PicturedFace({
  pictureIds,
  name,
  children,
}: {
  pictureIds: string[]
  name: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-full grid-cols-1 grid-rows-[minmax(min(--spacing(40),25dvh),1fr)_auto] md:h-full md:grid-cols-[55%_45%] md:grid-rows-1">
      <div className="flex md:flex-col">
        {pictureIds.map((id) => (
          <ExamplePicture key={id} id={id} name={name} className="flex-1" />
        ))}
      </div>
      <div className="relative flex flex-col gap-3 p-6 text-center md:overflow-y-auto md:pt-14">
        {children}
      </div>
    </div>
  )
}
