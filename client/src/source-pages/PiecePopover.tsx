import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { statusDescriptions, type WordStatus } from "./found-words"

/**
 * The SVG group of a piece of text whose words have this `status`, as a button
 * that opens a popover named `label` with the `content`. `group` is what the
 * group has besides that.
 */
export function PiecePopover({
  status,
  label,
  content,
  ...group
}: {
  status: WordStatus
  label: string
  content: ReactNode
} & ComponentPropsWithoutRef<"g">) {
  const button = useRef<SVGGElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  // The popover moves the focus only to and from HTML elements, not an SVG group.
  const focusButton = () => button.current?.focus({ preventScroll: true })
  return (
    <Popover
      open={isOpen}
      onOpenChange={(opens, { reason }) => {
        if (reason === "escape-key") focusButton()
        setIsOpen(opens)
      }}
    >
      <PopoverTrigger
        nativeButton={false}
        aria-description={statusDescriptions[status]}
        render={<g ref={button} {...group} />}
      />
      <PopoverContent
        aria-label={label}
        finalFocus={false}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return
          if (hasNextControl(event)) return
          // The browser goes on from the button.
          focusButton()
          setIsOpen(false)
        }}
        // A short text such as an article can stand for many words.
        className="max-h-(--available-height) w-fit max-w-(--available-width) overflow-y-auto"
      >
        {content}
      </PopoverContent>
    </Popover>
  )
}

/** Whether Tab, or Shift+Tab, moves the focus to another link or button of the popover. */
function hasNextControl({
  currentTarget,
  shiftKey,
}: KeyboardEvent<HTMLElement>) {
  const controls = [...currentTarget.querySelectorAll("a, button")]
  // -1 while the popover itself has the focus, from where Tab goes to the first one.
  const focused = controls.findIndex(
    (control) => control === document.activeElement
  )
  return controls[focused + (shiftKey ? -1 : 1)] !== undefined
}
