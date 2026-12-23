import { MoreVerticalIcon, NextIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/**
 * Legacy `card-actions`: the menu next to the grading buttons. Only "Skip
 * Card" so far; the other actions arrive with their backlog items.
 */
export function CardActions({ onSkip }: { onSkip: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Card actions"
            className="rounded-full bg-foreground/10 text-muted-foreground opacity-60 transition-opacity hover:bg-foreground/20 hover:opacity-100"
            // The card toggles on clicks around it, not on this one.
            onClick={(event) => event.stopPropagation()}
          />
        }
      >
        <HugeiconsIcon icon={MoreVerticalIcon} className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuItem onClick={onSkip}>
          <HugeiconsIcon icon={NextIcon} />
          Skip Card
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
