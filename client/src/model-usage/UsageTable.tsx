import {
  BubbleChatIcon,
  Image01Icon,
  VolumeHighIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { SortableHead } from "@/components/sortable-head"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  nextSorting,
  sortRows,
  type Sorting,
  type SortValues,
} from "@/lib/sorting"
import type { Call, CallType } from "./api"
import { taskName } from "./tasks"

const typeSymbols: Record<CallType, IconSvgElement> = {
  CHAT: BubbleChatIcon,
  IMAGE: Image01Icon,
  AUDIO: VolumeHighIcon,
}

/** A column the log can be sorted by. */
export type SortColumn = "time" | "type" | "model" | "operation" | "seconds"

/** What each column sorts a call by. */
const sortValues: SortValues<Call, SortColumn> = {
  time: (call) => Date.parse(call.createdAt),
  type: (call) => call.type,
  model: (call) => call.model,
  // By the name shown, not the stored one.
  operation: (call) => taskName(call.task),
  seconds: (call) => call.processingTimeMs,
}

/** When a call was made, in the learner's time zone, as "3/5/26, 2:30 PM". */
const callTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "short",
  timeStyle: "short",
})

/** The calls in the order given, until the learner sorts them by a column. */
export function UsageTable({
  calls,
  sorting,
  onSort,
}: {
  calls: Call[]
  sorting: Sorting<SortColumn>
  onSort: (sorting: Sorting<SortColumn>) => void
}) {
  function sortBy(column: SortColumn) {
    onSort(nextSorting(sorting, column))
  }

  return (
    <Table aria-label="Usage Logs">
      <TableHeader>
        <TableRow>
          <SortableHead
            name="Time"
            column="time"
            sorting={sorting}
            onSort={sortBy}
          />
          <SortableHead
            name="Type"
            column="type"
            sorting={sorting}
            onSort={sortBy}
          />
          <SortableHead
            name="Model"
            column="model"
            sorting={sorting}
            onSort={sortBy}
          />
          <SortableHead
            name="Operation"
            column="operation"
            sorting={sorting}
            onSort={sortBy}
          />
          <TableHead>Usage</TableHead>
          <TableHead>Per $1</TableHead>
          <SortableHead
            name="Seconds"
            column="seconds"
            sorting={sorting}
            onSort={sortBy}
          />
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortRows(calls, sorting, sortValues).map((call) => (
          <CallRow key={call.id} call={call} />
        ))}
      </TableBody>
    </Table>
  )
}

function CallRow({ call }: { call: Call }) {
  return (
    <TableRow>
      <TableCell>{callTime.format(new Date(call.createdAt))}</TableCell>
      <TableCell>
        <span className="flex items-center gap-2">
          <HugeiconsIcon
            icon={typeSymbols[call.type]}
            strokeWidth={2}
            aria-hidden
            className="size-4 shrink-0"
          />
          {call.type}
        </span>
      </TableCell>
      <TableCell>{call.model}</TableCell>
      <TableCell>{taskName(call.task)}</TableCell>
      <TableCell>{usage(call)}</TableCell>
      <TableCell>{call.callsPerDollar}</TableCell>
      <TableCell>
        {call.processingTimeMs === null ? "-" : call.processingTimeMs / 1000}
      </TableCell>
    </TableRow>
  )
}

/** What the call used, in the unit of its type; an amount that is not known counts as 0. */
function usage(call: Call): string {
  switch (call.type) {
    case "CHAT":
      return `${call.inputTokens ?? 0} / ${call.outputTokens ?? 0} tokens`
    case "IMAGE":
      return `${call.imageCount ?? 0} image(s)`
    case "AUDIO":
      return `${call.inputCharacters ?? 0} chars`
  }
}
