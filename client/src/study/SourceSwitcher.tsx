import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId } from "react"
import { AppLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { studyPagePath } from "@/sources/api"
import { StateCountBadges } from "./StateCountBadges"
import { useDueCounts, type SourceDueCounts } from "./api"
import { TurnSlot } from "./turn"

/**
 * A button named after the source `sourceId`, whose menu opens the study page
 * of any of the learner's sources, in the order the sources are listed, each
 * with its due counts.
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
    <>
      <TurnSlot />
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
            <SourceEntry key={source.id} source={source} />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

/** A menu entry named after `source`, with its due counts after the name. */
function SourceEntry({ source }: { source: SourceDueCounts }) {
  const nameId = useId()
  return (
    <DropdownMenuItem
      render={<AppLink href={studyPagePath(source.id)} />}
      aria-labelledby={nameId}
      className="justify-between gap-4"
    >
      <span id={nameId}>{source.name}</span>
      <StateCountBadges counts={source.due} label="Due cards" />
    </DropdownMenuItem>
  )
}
