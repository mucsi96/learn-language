import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
} from "react"
import { cardPagePath, returnAfterDelete } from "@/cards/api"
import { AppLink } from "@/components/nav-link"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { existingCard, noCard, type WordWithCard } from "./found-words"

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
        aria-description={
          words.every(({ card }) => card) ? existingCard : noCard
        }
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
          {words.map(({ word, translation, card }) =>
            card ? (
              <li
                key={`${word} ${translation?.cardId}`}
                lang="de"
                className="break-words"
              >
                <AppLink
                  href={cardPagePath(card.sourceId, card.id)}
                  state={returnAfterDelete}
                  aria-description={existingCard}
                  className="rounded-lg text-success-soft underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {word}
                </AppLink>
              </li>
            ) : (
              <li
                key={`${word} ${translation?.cardId}`}
                lang="de"
                aria-description={noCard}
                className="break-words text-warn-soft"
              >
                {word}
              </li>
            )
          )}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

/** Whether Tab, or Shift+Tab, moves the focus to another link of the list. */
function hasNextLink({ currentTarget, shiftKey }: KeyboardEvent<HTMLElement>) {
  const links = [...currentTarget.querySelectorAll("a")]
  // -1 while the list itself has the focus, from where Tab goes to the first link.
  const focused = links.findIndex((link) => link === document.activeElement)
  return links[focused + (shiftKey ? -1 : 1)] !== undefined
}
