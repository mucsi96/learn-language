import { Delete02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useState } from "react"
import { FilterSelect } from "@/components/filter-select"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { Sorting } from "@/lib/sorting"
import { useCalls, useClearCalls, type ClearFilter } from "./api"
import {
  callFilter,
  dateOptions,
  operationOptions,
  typeOptions,
  useToday,
  type UsageFilters,
} from "./usage-filters"
import { UsageTable, type SortColumn } from "./UsageTable"

/** The remembered calls that match the filters, which stand above them. */
export function UsageLog({
  filters,
  onFilter,
}: {
  filters: UsageFilters
  onFilter: (filters: UsageFilters) => void
}) {
  const today = useToday()
  const filter = callFilter(filters, today)
  const { data: calls, isPending } = useCalls(filter)
  // Kept here, so it outlasts the table while other calls are loading.
  const [sorting, setSorting] = useState<Sorting<SortColumn>>(null)
  const [openCallId, setOpenCallId] = useState<number | null>(null)

  function changeFilter(change: Partial<UsageFilters>) {
    setOpenCallId(null)
    onFilter({ ...filters, ...change })
  }

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div
          role="group"
          aria-label="Usage log filters"
          className="grid min-w-0 flex-1 gap-4 sm:grid-cols-3"
        >
          <FilterSelect
            label="Date"
            name="Filter by date"
            options={dateOptions(today)}
            value={filters.date}
            onChange={(date) => changeFilter({ date })}
          />
          <FilterSelect
            label="Type"
            name="Filter by type"
            options={typeOptions}
            value={filters.type}
            onChange={(type) => changeFilter({ type })}
          />
          <FilterSelect
            label="Operation"
            name="Filter by operation"
            options={operationOptions}
            value={filters.task}
            onChange={(task) => changeFilter({ task })}
          />
        </div>
        {filter.day && <ClearButton filter={{ ...filter, day: filter.day }} />}
      </div>
      {isPending ? (
        <Spinner
          aria-label="Loading usage logs"
          className="size-6 self-center"
        />
      ) : (
        // Without rows when loading failed, which is reported as a notification.
        <UsageTable
          calls={calls ?? []}
          sorting={sorting}
          onSort={setSorting}
          openCallId={openCallId}
          onOpen={setOpenCallId}
        />
      )}
    </>
  )
}

/** Clears the calls that match the filter at once, without asking. */
function ClearButton({ filter }: { filter: ClearFilter }) {
  const clearCalls = useClearCalls()
  const hint = "Clear filtered logs"
  return (
    <Tooltip>
      {/* The tooltip is only visual, so the button carries the hint for assistive technology. */}
      <TooltipTrigger
        aria-description={hint}
        render={
          <Button
            variant="destructive"
            className="self-end"
            disabled={clearCalls.isPending}
            onClick={() => clearCalls.mutate(filter)}
          >
            <HugeiconsIcon
              icon={Delete02Icon}
              strokeWidth={2}
              aria-hidden
              data-icon="inline-start"
            />
            Clear logs
          </Button>
        }
      />
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  )
}
