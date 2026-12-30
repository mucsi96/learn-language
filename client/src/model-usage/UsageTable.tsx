import {
  ArrowRight01Icon,
  BubbleChatIcon,
  Copy01Icon,
  Image01Icon,
  VolumeHighIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { cn } from "cn"
import { SortableHead } from "@/components/sortable-head"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { reportFailure } from "@/lib/query-client"
import {
  nextSorting,
  sortRows,
  type Sorting,
  type SortValues,
} from "@/lib/sorting"
import type { Call, CallType } from "./api"
import { diffLines, type DiffLine } from "./line-diff"
import { Rating } from "./Rating"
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

/**
 * The calls in the order given, until the learner sorts them by a column. The
 * open call shows its response, or how it differs from the primary answer,
 * below its row.
 */
export function UsageTable({
  calls,
  sorting,
  onSort,
  openCallId,
  onOpen,
}: {
  calls: Call[]
  sorting: Sorting<SortColumn>
  onSort: (sorting: Sorting<SortColumn>) => void
  openCallId: number | null
  /** Called with the call to open instead, or `null` to close the open one. */
  onOpen: (id: number | null) => void
}) {
  function sortBy(column: SortColumn) {
    onSort(nextSorting(sorting, column))
  }

  return (
    // The container a response takes its width from.
    <div className="@container">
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
            <TableHead>Diff</TableHead>
            <TableHead>Per $1</TableHead>
            <SortableHead
              name="Seconds"
              column="seconds"
              sorting={sorting}
              onSort={sortBy}
            />
            <TableHead>Rating</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortRows(calls, sorting, sortValues).map((call) => (
            <CallRows
              key={call.id}
              call={call}
              comparison={compareWithPrimary(call, calls)}
              open={call.id === openCallId}
              onToggle={() => onOpen(call.id === openCallId ? null : call.id)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * The lines of the primary answer and of the call's own; `null` when the call
 * is not compared or one of the two is empty.
 */
function compareWithPrimary(call: Call, calls: Call[]): DiffLine[] | null {
  if (call.primaryCallId === null || call.primaryCallId === call.id) return null
  const primary = calls.find(({ id }) => id === call.primaryCallId)
  if (!primary?.response || !call.response) return null
  return diffLines(primary.response, call.response)
}

/** The row of a call and, while it is open, the row with its answer. */
function CallRows({
  call,
  comparison,
  open,
  onToggle,
}: {
  call: Call
  comparison: DiffLine[] | null
  open: boolean
  onToggle: () => void
}) {
  if (call.response === null) {
    return <CallRow call={call} comparison={comparison} />
  }
  return (
    <>
      <CallRow
        call={call}
        comparison={comparison}
        toggle={{ open, onToggle }}
      />
      {open && <AnswerRow response={call.response} comparison={comparison} />}
    </>
  )
}

/** The row of a call; with `toggle`, a click on it shows or hides the response. */
function CallRow({
  call,
  comparison,
  toggle,
}: {
  call: Call
  comparison: DiffLine[] | null
  toggle?: { open: boolean; onToggle: () => void }
}) {
  return (
    <TableRow
      className={cn(toggle && "cursor-pointer")}
      onClick={toggle?.onToggle}
    >
      <TableCell>
        <span className="flex items-center gap-2">
          {toggle ? (
            // Without a handler of its own: pressing it reaches the row as a click.
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Expand"
              aria-expanded={toggle.open}
            >
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                strokeWidth={2}
                aria-hidden
                className={cn(toggle.open && "rotate-90")}
              />
            </Button>
          ) : (
            // As wide as the button, so the times line up.
            <span className="size-6 shrink-0" />
          )}
          {callTime.format(new Date(call.createdAt))}
        </span>
      </TableCell>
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
      <TableCell>
        <span className="flex items-center gap-2">
          {call.model}
          {call.primaryCallId === call.id && (
            <span className="inline-flex h-8 items-center rounded-lg border px-2 text-muted-foreground">
              primary
            </span>
          )}
        </span>
      </TableCell>
      <TableCell>{taskName(call.task)}</TableCell>
      <TableCell>{usage(call)}</TableCell>
      <TableCell>{comparison && <DiffSummary lines={comparison} />}</TableCell>
      <TableCell>{call.callsPerDollar}</TableCell>
      <TableCell>
        {call.processingTimeMs === null ? "-" : call.processingTimeMs / 1000}
      </TableCell>
      <TableCell>{call.type === "CHAT" && <Rating call={call} />}</TableCell>
    </TableRow>
  )
}

/** How many lines were added and removed, or that none were. */
function DiffSummary({ lines }: { lines: DiffLine[] }) {
  const added = lines.filter(({ change }) => change === "added").length
  const removed = lines.filter(({ change }) => change === "removed").length
  if (!added && !removed) {
    return <span className="text-muted-foreground">identical</span>
  }
  return (
    <span className="flex gap-2 tabular-nums">
      {added > 0 && <span className="text-success-soft">+{added}</span>}
      {removed > 0 && <span className="text-destructive-soft">-{removed}</span>}
    </span>
  )
}

/**
 * The response of a call or, when it is compared, its differences from the
 * primary answer. Stays in the visible part of the table, and as wide as it,
 * when the table scrolls sideways, so it can be read without scrolling.
 */
function AnswerRow({
  response,
  comparison,
}: {
  response: string
  comparison: DiffLine[] | null
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={9} className="p-0 whitespace-normal">
        <div className="sticky left-0 flex w-[100cqw] flex-col gap-1 p-3">
          <div className="flex items-center gap-2">
            <h2 className="font-medium text-strong-foreground">
              {comparison ? "Diff vs Primary" : "Response"}
            </h2>
            <CopyButton text={response} />
          </div>
          {comparison ? (
            <Comparison lines={comparison} />
          ) : (
            <p className="wrap-anywhere whitespace-pre-wrap">{response}</p>
          )}
        </div>
      </TableCell>
    </TableRow>
  )
}

/** Puts `text` on the clipboard. */
function CopyButton({ text }: { text: string }) {
  const name = "Copy to clipboard"
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={name}
            onClick={() => {
              navigator.clipboard.writeText(text).catch(reportFailure)
            }}
          >
            <HugeiconsIcon icon={Copy01Icon} strokeWidth={2} aria-hidden />
          </Button>
        }
      />
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  )
}

/** Every line on its own, with a sign before those that only one of the answers has. */
function Comparison({ lines }: { lines: DiffLine[] }) {
  return (
    // The signs hang in the padding, so the texts of all lines start at the same place.
    <div className="pl-[2ch] font-mono wrap-anywhere whitespace-pre-wrap">
      {lines.map(({ text, change }, index) => {
        switch (change) {
          case "removed":
            return (
              <del
                key={index}
                className="block -indent-[2ch] text-destructive-soft no-underline"
              >
                {`- ${text}`}
              </del>
            )
          case "added":
            return (
              <ins
                key={index}
                className="block -indent-[2ch] text-success-soft no-underline"
              >
                {`+ ${text}`}
              </ins>
            )
          case "kept":
            return (
              // An empty line keeps its height.
              <div key={index} className="min-h-lh">
                {text}
              </div>
            )
        }
      })}
    </div>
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
