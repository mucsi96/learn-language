import { pageTitle } from "@/lib/title"
import type { UsageFilters } from "./usage-filters"
import { UsageLog } from "./UsageLog"

/** The page that shows what the AI models did, what it cost and how long it took. */
export function ModelUsagePage({
  filters,
  onFilter,
}: {
  /** The filters of the usage log. */
  filters: UsageFilters
  onFilter: (filters: UsageFilters) => void
}) {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Model Usage")}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Model Usage Logs
        </h1>
        <p className="text-muted-foreground">
          Track AI model usage and costs across chat, image, and audio services.
        </p>
      </header>
      <UsageLog filters={filters} onFilter={onFilter} />
    </section>
  )
}
