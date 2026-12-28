import { useSyncExternalStore } from "react"
import { learnerDay } from "@/study/api"
import type { CallFilter, CallType } from "./api"
import { tasks, type Task } from "./tasks"

/** What the learner narrows the log down to. A call has to match every filter. */
export type UsageFilters = {
  date: DateFilter
  type: "ALL" | CallType
  task: "ALL" | Task
}

/** How many days before today the day of the calls is, or "ALL" for calls of any day. */
type DateFilter = "ALL" | number

/** How many days can be chosen, today included. */
const daysOnOffer = 30

/** The filters the log starts with. */
export const startingFilters: UsageFilters = {
  date: 0,
  type: "ALL",
  task: "ALL",
}

/** The options of the type filter, in the order they are offered. */
export const typeOptions: { value: UsageFilters["type"]; label: string }[] = [
  { value: "ALL", label: "All types" },
  { value: "CHAT", label: "CHAT" },
  { value: "IMAGE", label: "IMAGE" },
  { value: "AUDIO", label: "AUDIO" },
]

/** The options of the operation filter, in the order they are offered. */
export const operationOptions: {
  value: UsageFilters["task"]
  label: string
}[] = [{ value: "ALL", label: "All operations" }, ...tasks]

/** A day as "Mar 5". */
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
})

/** The options of the date filter on the day `today`: all dates, then the last days, newest first. */
export function dateOptions(
  today: Date
): { value: DateFilter; label: string }[] {
  return [
    { value: "ALL", label: "All dates" },
    ...Array.from({ length: daysOnOffer }, (_, days) => ({
      value: days,
      label: dayName(today, days),
    })),
  ]
}

function dayName(today: Date, days: number): string {
  if (days === 0) return "Today"
  if (days === 1) return "Yesterday"
  return shortDate.format(daysBefore(today, days))
}

/** The calls the filters mean on the day `today`. */
export function callFilter(
  { date, type, task }: UsageFilters,
  today: Date
): CallFilter {
  return {
    day: date === "ALL" ? null : learnerDay(daysBefore(today, date)),
    type: type === "ALL" ? null : type,
    task: task === "ALL" ? null : task,
  }
}

/** The midnight that many calendar days earlier; days are not all 24 hours long. */
function daysBefore(today: Date, days: number): Date {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - days)
}

/**
 * The learner's midnight today. A page left open past midnight learns of the
 * new day when its window gets the focus again.
 */
export function useToday(): Date {
  // As a number, which stays the same value for the whole day.
  return new Date(useSyncExternalStore(onWindowFocus, lastMidnight))
}

function lastMidnight(): number {
  return learnerDay(new Date()).dayStart.getTime()
}

function onWindowFocus(listener: () => void): () => void {
  window.addEventListener("focus", listener)
  return () => window.removeEventListener("focus", listener)
}
