import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
} from "react"
import { cn } from "cn"
import { cardPagePath, returnAfterDelete } from "@/cards/api"
import { AppLink } from "@/components/nav-link"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  statusDescriptions,
  statusOf,
  type WordStatus,
  type WordWithCard,
} from "./found-words"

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
  const button = useRef<SVGGElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  // The popover moves the focus only to and from HTML elements, not an SVG group.
  const focusButton = () => button.current?.focus({ preventScroll: true })
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        nativeButton={false}
        aria-description={statusDescriptions[statusOf(words)]}
        render={<g ref={button} {...group} />}
      />
      <PopoverContent
        aria-label={`Words for ${text}`}
        finalFocus={(closedWith) => {
          if (closedWith === "keyboard") focusButton()
          return false
        }}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return
          if (hasNextLink(event)) return
          // The browser goes on from the button.
          focusButton()
          setIsOpen(false)
        }}
        // A short text such as an article can stand for many words.
        className="max-h-(--available-height) w-fit max-w-(--available-width) overflow-y-auto"
      >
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
      </PopoverContent>
    </Popover>
  )
}

/** How a word of the list looks by its status. */
const looks: Record<WordStatus, string> = {
  card: "text-success-soft",
  new: "text-warn-soft",
  duplicate: "w-fit rounded-sm bg-warn px-1 text-warn-foreground",
  failed: "text-destructive-soft",
}

/** Whether Tab, or Shift+Tab, moves the focus to another link of the list. */
function hasNextLink({ currentTarget, shiftKey }: KeyboardEvent<HTMLElement>) {
  const links = [...currentTarget.querySelectorAll("a")]
  // -1 while the list itself has the focus, from where Tab goes to the first link.
  const focused = links.findIndex((link) => link === document.activeElement)
  return links[focused + (shiftKey ? -1 : 1)] !== undefined
}
