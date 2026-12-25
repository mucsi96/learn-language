import { useId } from "react"
import { cn } from "cn"
import { AppLink } from "@/components/nav-link"
import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { studyPagePath } from "@/sources/api"
import {
  useDueCounts,
  type DueCounts,
  type LearningState,
  type SourceDueCounts,
} from "@/study/api"

/** The learning states in the order a learner meets them, with their badges. */
const learningStates: {
  state: LearningState
  label: string
  className: string
}[] = [
  {
    state: "new",
    label: "New",
    className: "bg-primary text-primary-foreground",
  },
  {
    state: "learning",
    label: "Learning",
    className: "bg-success text-success-foreground",
  },
  {
    state: "review",
    label: "Review",
    className: "bg-warn text-warn-foreground",
  },
  {
    state: "relearning",
    label: "Relearning",
    className: "bg-destructive text-destructive-foreground",
  },
]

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
      {sources && sources.length > 0 && (
        <ul
          aria-label="Sources"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {sources.map((source) => (
            <li key={source.id}>
              <SourceTile source={source} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const tileClassName =
  "flex h-full flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"

/**
 * A source named after its heading: a link to its study page when it has
 * cards due, otherwise a dimmed link that opens nothing and takes no focus.
 */
function SourceTile({ source }: { source: SourceDueCounts }) {
  const headingId = useId()
  const content = (
    <>
      <h2
        id={headingId}
        className="min-w-0 font-heading text-lg font-semibold break-words text-strong-foreground"
      >
        {source.name}
      </h2>
      <DueCountBadges due={source.due} />
    </>
  )
  const hasDueCards = learningStates.some(({ state }) => source.due[state] > 0)
  if (!hasDueCards) {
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

/** One badge per learning state with cards due, in the order of the states. */
function DueCountBadges({ due }: { due: DueCounts }) {
  const shown = learningStates.filter(({ state }) => due[state] > 0)
  if (!shown.length) {
    return null
  }
  return (
    <ul aria-label="Due cards" className="flex flex-wrap gap-2">
      {shown.map(({ state, label, className }) => (
        <li
          key={state}
          aria-label={label}
          title={label}
          className={cn(
            "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium tabular-nums",
            className
          )}
        >
          {due[state]}
        </li>
      ))}
    </ul>
  )
}
