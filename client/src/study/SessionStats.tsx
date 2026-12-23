import {
  CheckmarkCircle02Icon,
  DashboardSpeed01Icon,
  ReplayIcon,
  Timer01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { useQuery } from "@tanstack/react-query"
import { cn } from "cn"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { fetchApi } from "@/lib/api"

/** `GET /api/source/{sourceId}/study-session/stats` (the SOLO fields F09 shows). */
type SessionStatsResponse = {
  totalDurationMs: number
  averageDurationMs: number
  goodCount: number
  badCount: number
}

/** Legacy `formatDuration`: rounded seconds, with minutes from 60 s on. */
function formatDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
}

/** Legacy's accuracy: the rounded share of good reviews, 0 without reviews. */
function accuracy(good: number, bad: number): number {
  const total = good + bad
  return total > 0 ? Math.round((good / total) * 100) : 0
}

/**
 * Legacy `app-session-stats` (SOLO) with its `app-stats-grid`: the statistics
 * of the source's session of the day, loaded on every mount; nothing while
 * they load, when there are none (204) or when loading fails.
 */
export function SessionStats({ sourceId }: { sourceId: string }) {
  const stats = useQuery({
    queryKey: ["study", sourceId, "stats"],
    queryFn: () =>
      fetchApi<SessionStatsResponse | undefined>(
        `/api/source/${encodeURIComponent(sourceId)}/study-session/stats`
      ).then((value) => value ?? null),
    gcTime: 0,
    staleTime: 0,
  })

  if (!stats.data) return null
  const { totalDurationMs, averageDurationMs, goodCount, badCount } = stats.data
  const percent = accuracy(goodCount, badCount)

  return (
    <div
      role="region"
      aria-label="Session statistics"
      className="mx-auto mt-6 w-full max-w-[480px]"
    >
      <div className="mb-6 grid grid-cols-2 gap-3">
        <StatCard
          name="Total time"
          icon={Timer01Icon}
          value={formatDuration(totalDurationMs)}
          label="Total time"
        />
        <StatCard
          name="Average per card"
          icon={DashboardSpeed01Icon}
          value={formatDuration(averageDurationMs)}
          label="Avg per card"
        />
        <StatCard
          name="Good reviews"
          icon={CheckmarkCircle02Icon}
          iconClassName="text-success"
          value={String(goodCount)}
          label="Good"
        />
        <StatCard
          name="Struggled reviews"
          icon={ReplayIcon}
          iconClassName="text-destructive"
          value={String(badCount)}
          label="Struggled"
        />
      </div>
      <div role="group" aria-label="Accuracy" className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <StatLabel>Accuracy</StatLabel>
          <span
            aria-label="value"
            className="text-2xl font-semibold text-foreground"
          >
            {percent}%
          </span>
        </div>
        <Progress
          value={percent}
          aria-label="Accuracy"
          className="[&_[data-slot=progress-track]]:h-1"
        />
      </div>
    </div>
  )
}

function StatCard({
  name,
  icon,
  iconClassName,
  value,
  label,
}: {
  name: string
  icon: IconSvgElement
  iconClassName?: string
  value: string
  label: string
}) {
  return (
    <Card
      role="group"
      aria-label={name}
      className="items-center gap-1 px-3 py-4"
    >
      <HugeiconsIcon
        icon={icon}
        className={cn("size-5 text-muted-foreground", iconClassName)}
      />
      <span
        aria-label="value"
        className="text-2xl font-semibold text-foreground"
      >
        {value}
      </span>
      <StatLabel>{label}</StatLabel>
    </Card>
  )
}

function StatLabel({ children }: { children: string }) {
  return (
    <span className="text-xs tracking-[0.05em] text-muted-foreground uppercase">
      {children}
    </span>
  )
}
