import { useRef, useState, type ComponentPropsWithoutRef } from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { noCard } from "./found-words"

/**
 * The SVG group of a piece of text that stands for several found words, as a
 * button that lists them. `group` is what the group has besides that.
 */
export function SeveralWords({
  text,
  words,
  ...group
}: { text: string; words: string[] } & ComponentPropsWithoutRef<"g">) {
  const button = useRef<SVGGElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  // The popover moves the focus only to and from HTML elements, not an SVG group.
  const focusButton = () => button.current?.focus({ preventScroll: true })
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        nativeButton={false}
        aria-description={noCard}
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
          // Nothing in the list takes the focus, so the browser goes on from the button.
          focusButton()
          setIsOpen(false)
        }}
        // A short text such as an article can stand for many words.
        className="max-h-(--available-height) w-fit max-w-(--available-width) overflow-y-auto"
      >
        <ul className="flex flex-col gap-2">
          {words.map((word) => (
            <li
              key={word}
              lang="de"
              aria-description={noCard}
              className="break-words text-warn-soft"
            >
              {word}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
