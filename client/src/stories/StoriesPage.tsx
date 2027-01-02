import { useId, useState, type ReactNode } from "react"
import { AppLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { germanOrder } from "@/lib/sorting"
import { useSource } from "@/sources/api"
import {
  storyPagePath,
  useStories,
  type ListedStory,
  type StoryStatus,
} from "./api"
import { StoriesFrame } from "./StoriesFrame"

const statusTexts: Record<StoryStatus, string> = {
  unprepared: "Not prepared",
  preparing: "Preparing",
  prepared: "Prepared",
  failed: "Preparation failed",
}

/** By number, and alphabetically by title for the same number. */
const inOrder = (stories: ListedStory[]) =>
  stories.toSorted(
    (a, b) => a.number - b.number || germanOrder.compare(a.title, b.title)
  )

/** The `stories` whose title, number or `level` contains `text`, whatever its case. */
function containing(
  text: string,
  stories: ListedStory[],
  level: string
): ListedStory[] {
  const searched = text.toLowerCase()
  return stories.filter(({ title, number }) =>
    [title, String(number), level].some((shown) =>
      shown.toLowerCase().includes(searched)
    )
  )
}

/** The Stories page of an audio collection: the stories that are in its folder now. */
export function StoriesPage({ sourceId }: { sourceId: string }) {
  const headingId = useId()
  const searchId = useId()
  const [searchText, setSearchText] = useState("")
  const source = useSource(sourceId)
  const { stories, isReading, readAgain } = useStories(sourceId)

  function content(): ReactNode {
    // The stories are shown with the source's level, so they wait for it.
    if (isReading || (stories && source.isPending)) {
      return (
        <Spinner
          aria-label="Discovering content"
          className="size-6 self-center"
        />
      )
    }
    if (!stories) return <DiscoveryFailed onRetry={readAgain} />
    const level = source.data?.languageLevel || "Unavailable"
    return (
      <StoryTable
        sourceId={sourceId}
        level={level}
        stories={inOrder(containing(searchText, stories, level))}
      />
    )
  }

  return (
    // Until the source is read, and for an unknown one, the identifier stands in.
    <StoriesFrame
      sourceId={sourceId}
      sourceName={source.data?.name ?? sourceId}
    >
      <section aria-labelledby={headingId} className="flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id={headingId}
            className="font-heading text-lg font-semibold text-strong-foreground"
          >
            Stories
          </h2>
          <Button
            variant="outline"
            disabled={isReading}
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            onClick={readAgain}
          >
            Refresh catalogue
          </Button>
        </header>
        <div className="flex flex-col gap-2 sm:max-w-sm">
          <Label htmlFor={searchId}>Search content</Label>
          <Input
            id={searchId}
            type="search"
            autoComplete="off"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
        {content()}
      </section>
    </StoriesFrame>
  )
}

function DiscoveryFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-destructive-soft px-4 py-2 text-sm text-destructive-soft-foreground">
      <p role="alert">Content discovery failed. Please retry.</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  )
}

/** The `stories` of a source at the language level `level`, in the order given. */
function StoryTable({
  sourceId,
  level,
  stories,
}: {
  sourceId: string
  level: string
  stories: ListedStory[]
}) {
  return (
    <Table aria-label="Source content">
      <TableHeader>
        <TableRow>
          <TableHead className="w-0">Number</TableHead>
          <TableHead>Title</TableHead>
          <TableHead className="w-0">Level</TableHead>
          <TableHead className="w-0">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stories.map(({ id, number, title, status }) => (
          <TableRow key={id}>
            <TableCell className="tabular-nums">{number}</TableCell>
            <TableCell className="min-w-40 wrap-anywhere whitespace-normal">
              <AppLink
                href={storyPagePath(sourceId, id)}
                className="rounded-lg font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {title}
              </AppLink>
            </TableCell>
            <TableCell>{level}</TableCell>
            <TableCell>{statusTexts[status]}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
