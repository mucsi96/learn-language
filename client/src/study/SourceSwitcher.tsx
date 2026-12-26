import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { AppLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { studyPagePath } from "@/sources/api"
import { useDueCounts } from "./api"

/**
 * A button named after the source `sourceId`, whose menu opens the study page
 * of any of the learner's sources, in the order the sources are listed.
 */
export function SourceSwitcher({ sourceId }: { sourceId: string }) {
  const { data: sources, isPending } = useDueCounts()

  if (isPending) {
    return (
      <div role="status" aria-label="Loading sources">
        <div className="h-8 w-32 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }
  // A failure is reported as a notification; the menu then has no entries.
  const current = sources?.find(({ id }) => id === sourceId)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="min-w-0 shrink sm:max-w-xs"
          />
        }
      >
        <span className="truncate">{current?.name ?? "Select source"}</span>
        <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto">
        {sources?.map((source) => (
          <DropdownMenuItem
            key={source.id}
            render={<AppLink href={studyPagePath(source.id)} />}
          >
            {source.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
