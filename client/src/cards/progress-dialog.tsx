import { useId, useRef, type ReactNode } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

/** How a mark tells each state: by its look, and in words for assistive technology. */
const looks = {
  waiting: {
    label: "Waiting",
    icon: Clock01Icon,
    className: "text-muted-foreground",
  },
  working: {
    label: "In progress",
    icon: Loading03Icon,
    className: "text-strong-foreground [&_svg]:animate-spin",
  },
  completed: {
    label: "Completed",
    icon: CheckmarkCircle02Icon,
    className: "text-success-soft hover:text-success-soft",
  },
  failed: {
    label: "Failed",
    icon: CancelCircleIcon,
    className: "text-destructive-soft hover:text-destructive-soft",
  },
}

/**
 * A card being worked on: what the learner knows it by, and a `hint` at what is
 * happening to it or what became of it.
 */
export type ProgressMark = {
  id: string
  name: string
  state: keyof typeof looks
  hint: string
}

/**
 * Shows how far the work on several cards is. It scrolls inside itself, and can
 * only be closed, or left through its `actions`, once the work is `finished`.
 */
export function ProgressDialog({
  title,
  finished,
  onClose,
  actions,
  children,
}: {
  title: string
  finished: boolean
  onClose: () => void
  actions?: ReactNode
  children: ReactNode
}) {
  const popup = useRef<HTMLDivElement>(null)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && finished) onClose()
      }}
    >
      <DialogContent
        ref={popup}
        // Not the first mark, whose hint would open with the dialog.
        initialFocus={popup}
        showCloseButton={false}
        className="flex max-h-[calc(100svh-2rem)] flex-col"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {/* Room at the sides, so scrolling does not cut off a mark's focus ring. */}
        <div className="-mx-1 min-h-0 overflow-y-auto p-1">{children}</div>
        {finished && (
          <DialogFooter>
            {actions}
            <DialogClose render={<Button variant="outline" />}>
              Close
            </DialogClose>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** A mark for each card, below how many of the `total` cards, by default those with a mark, are completed. */
export function ProgressMarks({
  heading,
  marks,
  total = marks.length,
}: {
  heading: string
  marks: ProgressMark[]
  total?: number
}) {
  const headingId = useId()
  const completed = marks.filter((mark) => mark.state === "completed").length
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={headingId} className="font-medium text-strong-foreground">
          {heading}
        </h3>
        <p className="text-muted-foreground tabular-nums">
          {completed} / {total}
        </p>
      </div>
      <ul aria-labelledby={headingId} className="flex flex-wrap gap-1">
        {marks.map((mark) => (
          <li key={mark.id}>
            <Mark mark={mark} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A card's state as an icon that shows its hint when pointed at or focused. */
function Mark({ mark: { name, state, hint } }: { mark: ProgressMark }) {
  const { label, icon, className } = looks[state]
  return (
    <Tooltip>
      {/* The tooltip is only visual, so the button carries the hint for assistive technology. */}
      <TooltipTrigger
        aria-label={name}
        aria-description={`${label}. ${hint}`}
        render={
          <Button variant="ghost" size="icon-sm" className={className}>
            <HugeiconsIcon
              icon={icon}
              strokeWidth={2}
              aria-hidden
              className="size-5"
            />
          </Button>
        }
      />
      <TooltipContent>
        <span className="line-clamp-4 wrap-anywhere">{hint}</span>
      </TooltipContent>
    </Tooltip>
  )
}

/** How many calls to a provider are running and how many wait for their turn. */
export function ProviderCalls({
  heading,
  active,
  waiting,
}: {
  heading: string
  active: number
  waiting: number
}) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      className="mt-6 flex flex-wrap items-baseline justify-between gap-2"
    >
      <h3 id={headingId} className="font-medium text-strong-foreground">
        {heading}
      </h3>
      <div className="flex flex-wrap gap-x-4 text-muted-foreground tabular-nums">
        <p>{active} active</p>
        <p>{waiting} waiting</p>
      </div>
    </section>
  )
}
