import { useId, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons"
import { AppLink } from "@/components/nav-link"
import { Button, buttonVariants } from "@/components/ui/button"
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
import type { CompletionStep, DraftProgress } from "./draft-completion"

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

/** What the learner reads while the models are asked for each step. */
const stepTexts: Record<CompletionStep, string> = {
  WORD_TYPE: "Detecting word type...",
  GENDER: "Detecting gender...",
  TRANSLATIONS: "Translating to multiple languages...",
  HUNGARIAN: "Translating to Hungarian...",
  ENGLISH: "Translating to English...",
  IMAGES: "Generating images...",
}

/** What is happening to the draft, or what became of it. */
function hint(draft: DraftProgress): string {
  switch (draft.state) {
    case "waiting":
      return `${draft.id}: Queued`
    case "working":
      return `${draft.text}: ${stepTexts[draft.step]}`
    case "completed":
      return `${draft.text}: Done`
    case "failed":
      return `${draft.id}: Error - ${draft.reason}`
  }
}

/**
 * Shows how far the completion of each draft is, and why drafts failed. It can
 * only be closed, or left to review the completed cards, once all are finished.
 */
export function CompletionDialog({
  progress,
  onClose,
}: {
  progress: DraftProgress[]
  onClose: () => void
}) {
  const headingId = useId()
  const imagesHeadingId = useId()
  const popup = useRef<HTMLDivElement>(null)
  const completed = progress.filter((draft) => draft.state === "completed")
  const failed = progress.filter((draft) => draft.state === "failed")
  const activeImages = progress.reduce(
    (sum, draft) => sum + (draft.state === "working" ? draft.activeImages : 0),
    0
  )
  const finished = completed.length + failed.length === progress.length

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
          <DialogTitle>Creating Cards</DialogTitle>
        </DialogHeader>
        {/* Room at the sides, so scrolling does not cut off a mark's focus ring. */}
        <div className="-mx-1 min-h-0 overflow-y-auto p-1">
          <section aria-labelledby={headingId} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 id={headingId} className="font-medium text-strong-foreground">
                Cards
              </h3>
              <p className="text-muted-foreground tabular-nums">
                {completed.length} / {progress.length}
              </p>
            </div>
            <ul aria-labelledby={headingId} className="flex flex-wrap gap-1">
              {progress.map((draft) => (
                <li key={draft.id}>
                  <Mark draft={draft} />
                </li>
              ))}
            </ul>
          </section>
          <section
            aria-labelledby={imagesHeadingId}
            className="mt-6 flex flex-wrap items-baseline justify-between gap-2"
          >
            <h3
              id={imagesHeadingId}
              className="font-medium text-strong-foreground"
            >
              Image API
            </h3>
            <div className="flex flex-wrap gap-x-4 text-muted-foreground tabular-nums">
              <p>{activeImages} active</p>
              {/* None ever waits: a picture is asked for as soon as its scene is known. */}
              <p>0 waiting</p>
            </div>
          </section>
          {/* Always there: only what is added to a known log is announced. */}
          <div role="log">
            {failed.length > 0 && (
              <div className="mt-6 flex flex-col gap-2">
                <h3 className="font-medium text-strong-foreground">
                  Some cards could not be created
                </h3>
                <ul className="flex flex-col gap-1 wrap-anywhere text-destructive-soft">
                  {failed.map((draft) => (
                    <li key={draft.id}>{hint(draft)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        {finished && (
          <DialogFooter>
            <AppLink href="/cards-in-review" className={buttonVariants()}>
              Review cards
            </AppLink>
            <DialogClose render={<Button variant="outline" />}>
              Close
            </DialogClose>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** A draft's state as an icon that shows its hint when pointed at or focused. */
function Mark({ draft }: { draft: DraftProgress }) {
  const { label, icon, className } = looks[draft.state]
  return (
    <Tooltip>
      {/* The tooltip is only visual, so the button carries the hint for assistive technology. */}
      <TooltipTrigger
        aria-label={draft.id}
        aria-description={`${label}. ${hint(draft)}`}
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
        <span className="line-clamp-4 wrap-anywhere">{hint(draft)}</span>
      </TooltipContent>
    </Tooltip>
  )
}
