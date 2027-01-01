import type { ComponentPropsWithoutRef } from "react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"
import { cardPagePath, returnAfterDelete } from "@/cards/api"
import { AppLink } from "@/components/nav-link"
import { PopoverClose } from "@/components/ui/popover"
import {
  statusDescriptions,
  statusOf,
  type WordStatus,
  type WordWithCard,
} from "./found-words"
import { PiecePopover } from "./PiecePopover"

/**
 * The SVG group of a piece of text that stands for several found words, as a
 * button that lists them, those with a card as links to it and the possible
 * duplicates as buttons that remove them. `onRemoveWord` gets the identifier of
 * the card that a removed word would have. `group` is what the group has besides that.
 */
export function SeveralWords({
  text,
  words,
  onRemoveWord,
  ...group
}: {
  text: string
  words: WordWithCard[]
  onRemoveWord: (cardId: string) => void
} & ComponentPropsWithoutRef<"g">) {
  return (
    <PiecePopover
      status={statusOf(words)}
      label={`Words for ${text}`}
      content={
        <ul className="flex flex-col gap-2">
          {words.map((found) => {
            const { word, translation, card } = found
            const status = statusOf([found])
            const key = `${word} ${translation?.cardId}`
            if (status === "duplicate" && translation) {
              return (
                <li
                  key={key}
                  className={cn(
                    "relative flex min-h-6 items-center gap-1",
                    looks[status]
                  )}
                >
                  {/* Spread over the sign, so that a click on it counts as well. */}
                  <PopoverClose
                    lang="de"
                    aria-description={statusDescriptions[status]}
                    onClick={() => onRemoveWord(translation.cardId)}
                    className="min-w-0 cursor-pointer text-left break-words outline-none after:absolute after:inset-0 after:rounded-sm focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                  >
                    {word}
                  </PopoverClose>
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    strokeWidth={2}
                    role="img"
                    aria-label="Remove"
                    className="size-4 shrink-0"
                  />
                </li>
              )
            }
            return card ? (
              <li key={key} lang="de" className="break-words">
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
                key={key}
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
