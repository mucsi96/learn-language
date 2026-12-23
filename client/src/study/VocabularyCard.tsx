import { cn } from "cn"
import { genderInfo } from "./genders"
import type { Card } from "./types"
import { wordTypeInfo } from "./wordTypes"

/**
 * Legacy `learn-vocabulary-card`: the Hungarian translation and example on the
 * front, the German word, its forms and the German example on the back.
 * The example images arrive in a later step; their section keeps its space.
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

  return (
    <article
      aria-label="Flashcard"
      className="relative flex flex-1 flex-col md:flex-row"
    >
      <div className="relative min-h-[min(10rem,25dvh)] w-full flex-1 overflow-hidden md:min-h-0 md:w-[55%] md:flex-none" />

      <div className="relative flex shrink-0 flex-col gap-4 p-4 md:min-w-0 md:flex-1 md:overflow-x-hidden md:overflow-y-auto">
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
