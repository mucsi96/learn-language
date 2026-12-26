import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { type SessionFigures, useSessionStatistics } from "./api"

/**
 * How the day's session went. Nothing while the statistics load, nor when that
 * fails, which is reported as a notification.
 */
export function SessionStatistics({
  sourceId,
  sessionId,
}: {
  sourceId: string
  sessionId: string
}) {
  const { data: statistics } = useSessionStatistics(sourceId, sessionId)
  if (statistics === undefined) return null
  return (
    <section
      aria-label="Session statistics"
      className="mx-auto w-full max-w-sm"
    >
      {statistics.map((figures, index) => (
        <Figures key={index} figures={figures} />
      ))}
    </section>
  )
}

/** A time in whole seconds, such as "45s", with minutes from one on: "2m 5s". */
function formatTime(ms: number): string {
  const seconds = Math.round(ms / 1000)
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
}

function Figures({
  figures: { totalTimeMs, averageTimeMs, good, struggled, accuracy },
}: {
  figures: SessionFigures
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Figure
        name="Total time"
        label="Total time"
        value={formatTime(totalTimeMs)}
      />
      <Figure
        name="Average per card"
        label="Avg per card"
        value={formatTime(averageTimeMs)}
      />
      <Figure name="Good reviews" label="Good" value={good} />
      <Figure name="Struggled reviews" label="Struggled" value={struggled} />
      <Figure
        name="Accuracy"
        label="Accuracy"
        value={`${accuracy}%`}
        className="col-span-full"
      >
        <div
          role="meter"
          aria-label="Accuracy"
          aria-valuenow={accuracy}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full bg-success-soft"
            style={{ width: `${accuracy}%` }}
          />
        </div>
      </Figure>
    </div>
  )
}

/** One figure: its value over its visible label, then `children`. */
function Figure({
  name,
  label,
  value,
  className,
  children,
}: {
  name: string
  label: string
  value: number | string
  className?: string
  children?: ReactNode
}) {
  return (
    <div
      role="group"
      aria-label={name}
      className={cn("rounded-xl border bg-card p-4 text-center", className)}
    >
      <p className="text-2xl font-semibold text-strong-foreground tabular-nums">
        {value}
      </p>
      <p className="text-sm text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}
