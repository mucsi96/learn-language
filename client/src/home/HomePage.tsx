import { cn } from "cn"
import { AppLink } from "@/components/nav-link"
import { StateChip } from "@/components/state-chip"
import { Spinner } from "@/components/ui/spinner"
import { useDocumentTitle } from "@/lib/title"
import { useSources, type Source } from "@/sources/useSources"
import { useDueCounts, type DueCount } from "./useDueCounts"

/**
 * The legacy home page: a loader until the sources and their due counts have
 * arrived, then the welcome and a tile per source with its due count chips.
 * When either request fails, legacy shows the welcome alone, and so does this
 * page. Source groups arrive with F33; until then every source is ungrouped.
 */
export function HomePage() {
  useDocumentTitle()
  const sources = useSources()
  const dueCounts = useDueCounts()

  if (sources.isPending || dueCounts.isPending) {
    return (
      <div className="flex justify-center py-12">
        <Spinner aria-label="Loading study overview" className="size-8" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1200px]">
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Welcome to Learn Language
      </h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        Select a source to start learning:
      </p>
      {/* A failed refetch keeps the cached data, so check the errors too. */}
      {!sources.isError &&
        !dueCounts.isError &&
        sources.data &&
        dueCounts.data &&
        sources.data.length > 0 && (
          <section aria-label="Ungrouped sources" className="mb-8">
            <div className="mt-5 grid auto-rows-fr grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-5">
              {sources.data.map((source) => (
                <SourceTile
                  key={source.id}
                  source={source}
                  dueCounts={dueCounts.data.filter(
                    ({ sourceId }) => sourceId === source.id
                  )}
                />
              ))}
            </div>
          </section>
        )}
    </div>
  )
}

function SourceTile({
  source,
  dueCounts,
}: {
  source: Source
  dueCounts: DueCount[]
}) {
  const hasDueCards = dueCounts.length > 0
  const linkClassName =
    "flex h-full items-center justify-center rounded-[inherit] p-6 text-center"
  const title = (
    <h2 className="m-0 flex flex-wrap items-center justify-center gap-2 text-xl/tight font-normal wrap-anywhere text-strong-foreground">
      {source.name}
      {/* Two sessions on one day would repeat a state, so keys use the position. */}
      {dueCounts.map(({ state, count }, index) => (
        <StateChip key={index} state={state} count={count} />
      ))}
    </h2>
  )

  return (
    <div
      role="group"
      aria-label={source.name}
      className={cn(
        "h-full min-w-0 rounded-xl border bg-card text-card-foreground",
        !hasDueCards && "opacity-50"
      )}
    >
      {hasDueCards ? (
        <AppLink
          href={`/sources/${encodeURIComponent(source.id)}/study`}
          className={cn(
            linkClassName,
            "outline-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-3"
          )}
        >
          {title}
        </AppLink>
      ) : (
        <a
          role="link"
          aria-disabled="true"
          tabIndex={-1}
          className={cn(linkClassName, "cursor-default")}
        >
          {title}
        </a>
      )}
    </div>
  )
}
