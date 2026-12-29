import { StarIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useModelSummaries, type ModelSummary as Summary } from "./api"
import { taskName } from "./tasks"

/** A cost as "$1,234.5000". */
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
})

/** How the models compare at each task, over all remembered calls. */
export function ModelSummary() {
  const { data: summaries, isPending } = useModelSummaries()

  if (isPending) {
    return (
      <Spinner
        aria-label="Loading model summary"
        className="size-6 self-center"
      />
    )
  }
  // The failure is reported as a notification; an unread summary is not an empty one.
  if (!summaries) return null
  if (!summaries.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No model data yet</EmptyTitle>
          <EmptyDescription>
            Model summaries will appear here once AI models are used and rated.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return tasksByName(summaries).map((task) => (
    <section key={task} className="flex min-w-0 flex-col gap-2">
      <h2 className="font-heading text-lg font-semibold text-strong-foreground">
        {taskName(task)}
      </h2>
      <TaskTable
        name={`${taskName(task)} summary`}
        models={summaries.filter((summary) => summary.task === task)}
      />
    </section>
  ))
}

/** Each summarized task once, in the alphabetical order of the names shown. */
function tasksByName(summaries: Summary[]): string[] {
  return [...new Set(summaries.map(({ task }) => task))].sort((a, b) =>
    taskName(a).localeCompare(taskName(b), "en")
  )
}

/** The models of one task, in the order given. */
function TaskTable({ name, models }: { name: string; models: Summary[] }) {
  return (
    <Table aria-label={name}>
      <TableHeader>
        <TableRow>
          <TableHead>Model</TableHead>
          <TableHead>Total Calls</TableHead>
          <TableHead>Rated Calls</TableHead>
          <TableHead>Avg Rating</TableHead>
          <TableHead>Total Cost</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {models.map((summary) => (
          <TableRow key={summary.model}>
            <TableCell>{summary.model}</TableCell>
            <TableCell>{summary.totalCalls}</TableCell>
            <TableCell>{summary.ratedCalls}</TableCell>
            <TableCell>
              <AverageRating rating={summary.averageRating} />
            </TableCell>
            <TableCell>{dollars.format(summary.totalCostUsd)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function AverageRating({ rating }: { rating: number | null }) {
  if (rating === null) return "-"
  return (
    <span className="flex items-center gap-1">
      <HugeiconsIcon
        icon={StarIcon}
        strokeWidth={2}
        aria-hidden
        className="size-4 shrink-0 fill-current text-primary"
      />
      {rating.toFixed(2)}
    </span>
  )
}
