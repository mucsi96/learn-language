import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId, type ReactNode } from "react"
import { AppLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/**
 * A button named after the source `sourceId`, whose menu links to a page of any
 * of `sources`, in their order. `sources` is `undefined` while `isPending`, when
 * a placeholder is shown, and when they could not be read, which is reported as
 * a notification; the menu then has no entries.
 */
export function SourceMenu<Source extends { id: string; name: string }>({
  sourceId,
  sources,
  isPending,
  pathOf,
  detailsOf,
}: {
  sourceId: string
  sources: Source[] | undefined
  isPending: boolean
  /** The address that the entry of a source leads to. */
  pathOf: (source: Source) => string
  /** What the entry of a source shows after the name, which is no part of it. */
  detailsOf?: (source: Source) => ReactNode
}) {
  if (isPending) {
    return (
      <div role="status" aria-label="Loading sources">
        <div className="h-8 w-32 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }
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
      <DropdownMenuContent
        align="start"
        className="w-auto max-w-(--available-width)"
      >
        {sources?.map((source) => (
          <SourceEntry
            key={source.id}
            name={source.name}
            path={pathOf(source)}
            details={detailsOf?.(source)}
          />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** A menu entry named `name` that leads to `path`, with `details` after the name. */
function SourceEntry({
  name,
  path,
  details,
}: {
  name: string
  path: string
  details: ReactNode
}) {
  const nameId = useId()
  return (
    <DropdownMenuItem
      render={<AppLink href={path} />}
      aria-labelledby={nameId}
      className="justify-between gap-4"
    >
      <span id={nameId} className="min-w-0 wrap-anywhere">
        {name}
      </span>
      {details}
    </DropdownMenuItem>
  )
}
