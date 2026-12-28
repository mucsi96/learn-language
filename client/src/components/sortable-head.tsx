import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"
import { TableHead } from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { Sorting } from "@/lib/sorting"

/**
 * A column header that sorts the table when clicked. With an explanation it
 * also explains itself when pointed at or focused. The tooltip is only visual,
 * so the button carries the explanation for assistive technology.
 */
export function SortableHead<Column extends string>({
  name,
  column,
  sorting,
  onSort,
  explanation,
}: {
  name: string
  column: Column
  sorting: Sorting<Column>
  onSort: (column: Column) => void
  explanation?: string
}) {
  const direction = sorting?.column === column ? sorting.direction : undefined
  const button = (
    <button
      type="button"
      className="flex h-12 w-full cursor-pointer items-center gap-1 px-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      onClick={() => onSort(column)}
    >
      {name}
      {/* Takes its space even while hidden, so sorting never changes the column widths. */}
      <HugeiconsIcon
        icon={direction === "descending" ? ArrowDown01Icon : ArrowUp01Icon}
        strokeWidth={2}
        aria-hidden
        className={cn("size-4 shrink-0", !direction && "invisible")}
      />
    </button>
  )

  return (
    <TableHead className="p-0" aria-sort={direction}>
      {explanation ? (
        <Tooltip>
          {/* Stays open on a click, while the learner goes through the directions. */}
          <TooltipTrigger
            closeOnClick={false}
            aria-description={explanation}
            render={button}
          />
          <TooltipContent>{explanation}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
    </TableHead>
  )
}
