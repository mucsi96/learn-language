import type { ComponentPropsWithoutRef } from "react"
import { cn } from "cn"
import { cardPagePath, returnAfterDelete } from "@/cards/api"
import { AppLink } from "@/components/nav-link"
import {
  statusDescriptions,
  statusOf,
  type WordStatus,
  type WordWithCard,
} from "./found-words"
import { PiecePopover } from "./PiecePopover"

/**
 * The SVG group of a piece of text that stands for several found words, as a
 * button that lists them, those with a card as links to it. `group` is what the
 * group has besides that.
 */
export function SeveralWords({
  text,
  words,
  ...group
}: { text: string; words: WordWithCard[] } & ComponentPropsWithoutRef<"g">) {
  return (
    <PiecePopover
      status={statusOf(words)}
      label={`Words for ${text}`}
      content={
        <ul className="flex flex-col gap-2">
          {words.map((found) => {
            const { word, translation, card } = found
            const status = statusOf([found])
            return card ? (
              <li
                key={`${word} ${translation?.cardId}`}
                lang="de"
                className="break-words"
              >
                <AppLink
                  href={cardPagePath(card.sourceId, card.id)}
                  state={returnAfterDelete}
                  aria-description={statusDescriptions[status]}
                  className={cn(
                    "rounded-lg underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    looks[status]
                  )}
                >
                  {word}
                </AppLink>
              </li>
            ) : (
              <li
                key={`${word} ${translation?.cardId}`}
                lang="de"
                aria-description={statusDescriptions[status]}
                className={cn("break-words", looks[status])}
              >
                {word}
              </li>
            )
          })}
        </ul>
      }
      {...group}
    />
  )
}

/** How a word of the list looks by its status. */
const looks: Record<WordStatus, string> = {
  card: "text-success-soft",
  new: "text-warn-soft",
  duplicate: "w-fit rounded-sm bg-warn px-1 text-warn-foreground",
  failed: "text-destructive-soft",
}
