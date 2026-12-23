import { useQuery } from "@tanstack/react-query"
import { cn } from "cn"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchAssetUrl } from "@/lib/api"
import { genderInfo } from "./genders"
import type { Card } from "./types"
import { wordTypeInfo } from "./wordTypes"

/**
 * Legacy `learn-vocabulary-card`: the favorite images of the selected example,
 * the Hungarian translation and example on the front, the German word, its
 * forms and the German example on the back.
 */
export function VocabularyCard({
  card,
  isRevealed,
}: {
  card: Card
  isRevealed: boolean
}) {
  const { data } = card
  const selectedExample = data.examples?.find((example) => example.isSelected)
  const word = isRevealed ? data.word : data.translation?.hu
  const example = isRevealed ? selectedExample?.de : selectedExample?.hu
  const wordType = wordTypeInfo(data.type)
  const gender = isRevealed ? genderInfo(data.gender) : undefined
  const favoriteImages =
    selectedExample?.images?.filter((image) => image.isFavorite) ?? []

  return (
    <article
      aria-label="Flashcard"
      className="relative flex flex-1 flex-col md:min-h-0 md:flex-row"
    >
      <div className="relative min-h-[min(10rem,25dvh)] w-full flex-1 overflow-hidden md:min-h-0 md:w-[55%] md:flex-none">
        {favoriteImages.length > 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            {favoriteImages.map((image, index) => (
              // Ids may repeat; legacy tracks the images by position.
              <ExampleImage key={index} id={image.id} alt={example ?? ""} />
            ))}
          </div>
        )}
      </div>

      {/* Named so the column that scrolls long texts on wide screens can be
          found by role. */}
      <div
        role="group"
        aria-label="Card text"
        className="relative flex shrink-0 flex-col gap-4 p-4 md:min-w-0 md:flex-1 md:overflow-x-hidden md:overflow-y-auto">
        <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
          {wordType && (
            <div
              aria-label="Word type"
              className={cn(
                "inline-flex h-6 min-w-6 items-center justify-center rounded-2xl px-2 text-[0.9rem] font-medium text-white",
                wordType.className
              )}
            >
              {wordType.name}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col items-center gap-2 text-center md:mt-10 md:gap-4">
          <h2
            className={cn(
              "m-0 text-[2rem] leading-[1.2] font-medium wrap-break-word text-foreground md:text-[2.5rem]",
              gender?.className
            )}
          >
            {word}
          </h2>
        </div>

        {gender && <span className="sr-only">Gender: {gender.name}</span>}
        {data.forms?.length ? (
          <div className={cn("mb-4", !isRevealed && "invisible")}>
            <p className="m-0 text-center text-lg/snug text-muted-foreground opacity-70">
              {data.forms.join(", ")}
            </p>
          </div>
        ) : null}
        <div className="px-4 py-2 md:p-4">
          <p className="m-0 text-center text-[1.2rem]/[1.6] text-foreground">
            {example}
          </p>
        </div>
      </div>
    </article>
  )
}

/** One stored image, fetched with the token and shown from a blob URL. */
function ExampleImage({ id, alt }: { id: string; alt: string }) {
  const { data: url, isPending } = useQuery({
    queryKey: ["image", id],
    queryFn: () => fetchAssetUrl(`/api/image/${id}`),
    staleTime: Infinity,
  })

  if (url) {
    return (
      <img src={url} alt={alt} className="h-full w-full min-w-0 object-cover" />
    )
  }
  return isPending ? (
    <Skeleton className="h-full w-full min-w-0 rounded-none" />
  ) : null
}
