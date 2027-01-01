import type { PageImageFile } from "./api"

/**
 * The picture of a page, as wide as the page and in its own proportions. Until it
 * `isLoaded` nothing of it is shown, not even the space it takes.
 */
export function PageImage({
  image,
  isLoaded,
  onLoad,
  onError,
}: {
  image: PageImageFile
  isLoaded: boolean
  onLoad: () => void
  onError: () => void
}) {
  return (
    <section aria-label="Page content" hidden={!isLoaded}>
      <img
        src={`/api/page-images/${image.id}`}
        alt={image.fileName}
        onLoad={onLoad}
        onError={onError}
        className="block h-auto w-full"
      />
    </section>
  )
}
