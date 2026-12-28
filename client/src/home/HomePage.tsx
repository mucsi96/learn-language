import { useId } from "react"
import { cn } from "cn"
import { AppLink } from "@/components/nav-link"
import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { sourceSections } from "@/source-groups/sections"
import { studyPagePath } from "@/sources/api"
import { StateCountBadges, hasDueCards } from "@/study/StateCountBadges"
import { useDueCounts, type SourceDueCounts } from "@/study/api"

/** The learner's sources with what is due today in each. */
export function HomePage() {
  const { data: sources, isPending } = useDueCounts()

  if (isPending) {
    return (
      <section className="flex justify-center">
        <title>{pageTitle()}</title>
        <Spinner aria-label="Loading study overview" className="size-6" />
      </section>
    )
  }
  // A failure is reported as a notification; the welcome stays without tiles.
  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle()}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Welcome to Learn Language
        </h1>
        <p className="text-muted-foreground">
          Select a source to start learning:
        </p>
      </header>
      {sourceSections(sources ?? []).map(({ id, heading, sources }) =>
        heading === null ? (
          <SourceTiles
            key={id}
            name="Sources"
            sources={sources}
            headingLevel="h2"
          />
        ) : (
          <section
            key={id}
            aria-label={`${heading} sources`}
            className="flex min-w-0 flex-col gap-3"
          >
            <h2 className="min-w-0 font-heading text-xl font-semibold break-words text-strong-foreground">
              {heading}
            </h2>
            <SourceTiles sources={sources} headingLevel="h3" />
          </section>
        )
      )}
    </section>
  )
}

/** The tile's heading, one level below the heading it stands under. */
type TileHeading = "h2" | "h3"

function SourceTiles({
  name,
  sources,
  headingLevel,
}: {
  /** What assistive technology calls the list; left out inside a named section. */
  name?: string
  sources: SourceDueCounts[]
  headingLevel: TileHeading
}) {
  return (
    <ul
      aria-label={name}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {sources.map((source) => (
        <li key={source.id}>
          <SourceTile source={source} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  )
}

const tileClassName =
  "flex h-full flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"

/**
 * A source named after its heading: a link to its study page when it has
 * cards due, otherwise a dimmed link that opens nothing and takes no focus.
 */
function SourceTile({
  source,
  headingLevel: Heading,
}: {
  source: SourceDueCounts
  headingLevel: TileHeading
}) {
  const headingId = useId()
  const content = (
    <>
      <Heading
        id={headingId}
        className="min-w-0 font-heading text-lg font-semibold break-words text-strong-foreground"
      >
        {source.name}
      </Heading>
      <StateCountBadges counts={source.due} label="Due cards" />
    </>
  )
  if (!hasDueCards(source.due)) {
    return (
      <div
        role="link"
        aria-disabled="true"
        aria-labelledby={headingId}
        className={cn(tileClassName, "opacity-50")}
      >
        {content}
      </div>
    )
  }
  return (
    <AppLink
      href={studyPagePath(source.id)}
      aria-labelledby={headingId}
      className={cn(
        tileClassName,
        "transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      )}
    >
      {content}
    </AppLink>
  )
}
