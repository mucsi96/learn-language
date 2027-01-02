import { cn } from "@/lib/utils"
import type { WordType } from "./api"
import { wordTypeColors, wordTypeNames } from "./vocabulary"

/** A word's type by its Hungarian name, in the colour of the type. */
export function WordTypeLabel({ wordType }: { wordType: WordType }) {
  return (
    <dl>
      <dt className="sr-only">Word type</dt>
      <dd
        className={cn(
          "inline-flex rounded-md border border-current px-2 py-0.5 text-sm font-medium",
          wordTypeColors[wordType]
        )}
      >
        {wordTypeNames[wordType]}
      </dd>
    </dl>
  )
}
