import {
  BubbleChatIcon,
  Image01Icon,
  VolumeHighIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useCalls, type Call, type CallType } from "./api"
import { taskName } from "./tasks"

const typeSymbols: Record<CallType, IconSvgElement> = {
  CHAT: BubbleChatIcon,
  IMAGE: Image01Icon,
  AUDIO: VolumeHighIcon,
}

/** When a call was made, in the learner's time zone, as "3/5/26, 2:30 PM". */
const callTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "short",
  timeStyle: "short",
})

/** The remembered calls, newest first. */
export function UsageTable() {
  const { data: calls, isPending } = useCalls()

  if (isPending) {
    return (
      <Spinner aria-label="Loading usage logs" className="size-6 self-center" />
    )
  }

  return (
    <Table aria-label="Usage Logs">
      <TableHeader>
        <TableRow>
          <TableHead>Time</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Model</TableHead>
          <TableHead>Operation</TableHead>
          <TableHead>Usage</TableHead>
          <TableHead>Per $1</TableHead>
          <TableHead>Seconds</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {/* Without rows when loading failed, which is reported as a notification. */}
        {calls?.map((call) => (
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
