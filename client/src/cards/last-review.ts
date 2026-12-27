const daysPerMonth = 30
const daysPerYear = 365

/**
 * How long ago a card was last graded, in words: in days up to a month, then
 * in whole months of 30 days and, from a year on, whole years of 365 days.
 */
export function lastReviewText(daysAgo: number): string {
  if (daysAgo === 0) return "Today"
  if (daysAgo === 1) return "Yesterday"
  if (daysAgo < daysPerMonth) return `${daysAgo} days ago`
  if (daysAgo < daysPerYear) {
    return ago(Math.floor(daysAgo / daysPerMonth), "month")
  }
  return ago(Math.floor(daysAgo / daysPerYear), "year")
}

function ago(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`
}
