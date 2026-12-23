import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import type { Grade } from "./fsrs"

const buttonClass =
  "min-h-11 min-w-0 flex-1 rounded-xl p-2 text-sm md:min-h-12 md:gap-2 md:px-3 md:py-4 md:text-base"

/** Legacy `card-grading-buttons`: Incorrect grades Again, Correct grades Good. */
export function GradingButtons({
  onGrade,
  disabled,
  className,
}: {
  onGrade: (grade: Grade) => void
  disabled: boolean
  className?: string
}) {
  return (
    <div className={cn("flex w-full min-w-0 gap-2 md:gap-3", className)}>
      <Button
        variant="destructive"
        className={buttonClass}
        disabled={disabled}
        onClick={() => onGrade("Again")}
      >
        <HugeiconsIcon icon={Cancel01Icon} className="hidden md:inline-flex" />
        Incorrect
      </Button>
      <Button
        className={cn(
          buttonClass,
          "bg-success text-success-foreground hover:bg-success-active"
        )}
        disabled={disabled}
        onClick={() => onGrade("Good")}
      >
        <HugeiconsIcon icon={Tick02Icon} className="hidden md:inline-flex" />
        Correct
      </Button>
    </div>
  )
}
