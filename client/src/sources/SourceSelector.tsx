import { StateChip } from "@/components/state-chip"
import { AppLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { useDueCounts } from "@/home/useDueCounts"
import { useSources } from "@/sources/useSources"

/**
 * Legacy `source-selector` in study mode: a menu of the sources with their due
 * counts, linking to their study pages. Like legacy, the placeholder replaces
 * the button whenever the sources or the due counts are (re)loading.
 */
export function SourceSelector({ sourceId }: { sourceId: string }) {
  const sources = useSources()
  const dueCounts = useDueCounts()

  if (sources.isFetching || dueCounts.isFetching) {
    return (
      <Skeleton aria-hidden className="h-9 w-[150px] shrink-0 rounded-lg" />
    )
  }

  const selected = sources.data?.find((source) => source.id === sourceId)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" className="h-9 max-w-full px-4" />}
      >
        <span className="truncate">{selected?.name ?? "Select source"}</span>
      </DropdownMenuTrigger>
      {/* Legacy `mat-menu` is at most 280px wide; longer names wrap. */}
      <DropdownMenuContent align="end" className="w-auto max-w-[280px]">
        {sources.data?.map((source) => (
          <DropdownMenuItem
            key={source.id}
            render={
              <AppLink
                href={`/sources/${encodeURIComponent(source.id)}/study`}
              />
            }
            className="gap-4"
          >
            {source.name}
            {/* Two sessions on one day would repeat a state, so keys use the position. */}
            {dueCounts.data
              ?.filter((count) => count.sourceId === source.id)
              .map(({ state, count }, index) => (
                <StateChip key={index} state={state} count={count} />
              ))}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
