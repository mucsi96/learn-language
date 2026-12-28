import { useState } from "react"
import { FilterSelect } from "@/components/filter-select"
import { Spinner } from "@/components/ui/spinner"
import type { Sorting } from "@/lib/sorting"
import { useCalls } from "./api"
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
  const { data: calls, isPending } = useCalls(callFilter(filters, today))
  // Kept here, so it outlasts the table while other calls are loading.
  const [sorting, setSorting] = useState<Sorting<SortColumn>>(null)
  const [openCallId, setOpenCallId] = useState<number | null>(null)

  function changeFilter(change: Partial<UsageFilters>) {
    setOpenCallId(null)
    onFilter({ ...filters, ...change })
  }

  return (
    <>
      <div
        role="group"
        aria-label="Usage log filters"
        className="grid gap-4 sm:grid-cols-3"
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
