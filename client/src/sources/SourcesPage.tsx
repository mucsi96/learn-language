import { useState, type ReactNode } from "react"
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { AppLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cardsPagePath, type CardView } from "@/cards/api"
import { pageTitle } from "@/lib/title"
import { StateCountBadges } from "@/study/StateCountBadges"
import { AddSourceDialog } from "./AddSourceDialog"
import {
  jsonPagePath,
  useDeleteSource,
  useSources,
  useUpdateSource,
  type CardCounts,
  type ReadinessCounts,
  type Source,
} from "./api"
import { DeleteSourceDialog } from "./DeleteSourceDialog"
import { EditSourceDialog } from "./EditSourceDialog"

export function SourcesPage() {
  const { data: sources, isPending, isError } = useSources()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Source | null>(null)
  // Held here, not in the dialogs, which close before their requests finish.
  const updateSource = useUpdateSource()
  const deleteSource = useDeleteSource()
  const addSourceButton = (
    <Button onClick={() => setAdding(true)}>Add Source</Button>
  )
  const empty = sources?.length === 0

  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle("Sources")}</title>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
            Sources
          </h1>
          <p className="text-muted-foreground">Manage your learning sources</p>
        </div>
        {/* Without sources the empty state offers the button instead. */}
        {!isPending && !empty && addSourceButton}
      </header>
      <SourceList
        sources={sources}
        isPending={isPending}
        isError={isError}
        addSourceButton={addSourceButton}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      <AddSourceDialog open={adding} onOpenChange={setAdding} />
      <EditSourceDialog
        sourceId={editing}
        onClose={() => setEditing(null)}
        onUpdate={(id, changes) => updateSource.mutate({ id, changes })}
      />
      <DeleteSourceDialog
        source={deleting}
        onClose={() => setDeleting(null)}
        onDelete={(id) => deleteSource.mutate(id)}
      />
    </section>
  )
}

function SourceList({
  sources,
  isPending,
  isError,
  addSourceButton,
  onEdit,
  onDelete,
}: {
  sources: Source[] | undefined
  isPending: boolean
  isError: boolean
  addSourceButton: ReactNode
  onEdit: (id: string) => void
  onDelete: (source: Source) => void
}) {
  if (isPending) {
    return (
      <Spinner aria-label="Loading sources" className="size-6 self-center" />
    )
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (isError || !sources) {
    return null
  }
  if (!sources.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No sources yet</EmptyTitle>
          <EmptyDescription>
            Create your first source to start adding cards.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{addSourceButton}</EmptyContent>
      </Empty>
    )
  }
  return <SourceTable sources={sources} onEdit={onEdit} onDelete={onDelete} />
}

function SourceTable({
  sources,
  onEdit,
  onDelete,
}: {
  sources: Source[]
  onEdit: (id: string) => void
  onDelete: (source: Source) => void
}) {
  return (
    <Table aria-label="Sources">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead className="w-0">Level</TableHead>
          <TableHead className="w-0">Cards</TableHead>
          <TableHead className="w-0">States</TableHead>
          <TableHead className="w-0">Readiness</TableHead>
          <TableHead className="w-0">Attention</TableHead>
          <TableHead className="w-0">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sources.map((source) => (
          <TableRow key={source.id}>
            <TableCell className="min-w-40 break-words whitespace-normal">
              {source.name}
            </TableCell>
            <TableCell>{source.languageLevel}</TableCell>
            <TableCell>{source.cards.total}</TableCell>
            <TableCell>
              {/* As wide as all badges, so they stay on one line. */}
              <div className="w-max">
                <StateCountBadges
                  counts={source.cards.states}
                  label="Ready cards by learning state"
                />
              </div>
            </TableCell>
            <TableCell>
              <ReadinessBreakdown counts={source.cards.readiness} />
            </TableCell>
            <TableCell>
              <Attention source={source} />
            </TableCell>
            <TableCell>
              <SourceActions
                source={source}
                onEdit={() => onEdit(source.id)}
                onDelete={() => onDelete(source)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Each readiness the table counts, in the order it is shown. */
const readinessLabels: { readiness: keyof ReadinessCounts; label: string }[] = [
  { readiness: "ready", label: "Ready" },
  { readiness: "known", label: "Known" },
  { readiness: "inReview", label: "In Review" },
  { readiness: "reviewed", label: "Reviewed" },
]

/** One count per readiness that any card has. */
function ReadinessBreakdown({ counts }: { counts: ReadinessCounts }) {
  const shown = readinessLabels.filter(({ readiness }) => counts[readiness] > 0)
  if (!shown.length) {
    return null
  }
  return (
    <ul aria-label="Cards by readiness" className="flex gap-3">
      {shown.map(({ readiness, label }) => (
        <li key={readiness}>{`${label} ${counts[readiness]}`}</li>
      ))}
    </ul>
  )
}

/** Each reason a source needs attention, in the order it is shown, with the view listing its cards. */
const attentionReasons: {
  count: "flagged" | "drafts" | "suggestedKnown" | "unhealthy"
  words: string
  view: CardView
}[] = [
  { count: "flagged", words: "flagged", view: "flagged" },
  { count: "drafts", words: "draft", view: "draft" },
  {
    count: "suggestedKnown",
    words: "suggested known",
    view: "suggested-known",
  },
  { count: "unhealthy", words: "unhealthy", view: "unhealthy" },
]

/** Whether any reason for attention applies to any of the source's cards. */
function needsAttention(cards: CardCounts) {
  return attentionReasons.some(({ count }) => cards[count] > 0)
}

/** One count per reason that applies to any card, linked to the cards it counts, or "All clear". */
function Attention({ source: { id, name, cards } }: { source: Source }) {
  if (!needsAttention(cards)) {
    return "All clear"
  }
  const shown = attentionReasons.filter(({ count }) => cards[count] > 0)
  return (
    <ul aria-label="Reasons for attention" className="flex gap-2">
      {shown.map(({ count, words, view }) => (
        <li key={count}>
          <AppLink
            href={cardsPagePath(id, view)}
            aria-label={`${name}: ${cards[count]} ${words} cards`}
            className="inline-flex h-8 items-center rounded-lg border px-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:border-ring hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {`${cards[count]} ${words}`}
          </AppLink>
        </li>
      ))}
    </ul>
  )
}

/**
 * The actions on one source. Every source has cards, and every source is a JSON source,
 * so each has its JSON page.
 */
function SourceActions({
  source,
  onEdit,
  onDelete,
}: {
  source: Source
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${source.name}`}
          />
        }
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuItem render={<AppLink href={cardsPagePath(source.id)} />}>
          Cards
        </DropdownMenuItem>
        <DropdownMenuItem render={<AppLink href={jsonPagePath(source.id)} />}>
          Pages
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
