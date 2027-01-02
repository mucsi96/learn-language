import { useId, useState, type ReactNode } from "react"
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
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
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
import { sourceSections } from "@/source-groups/sections"
import { StateCountBadges } from "@/study/StateCountBadges"
import { wordsPagePath } from "@/word-triage/api"
import { AddSourceDialog } from "./AddSourceDialog"
import {
  useDeleteSource,
  useSources,
  useUpdateSource,
  type ReadinessCounts,
  type Source,
} from "./api"
import { DeleteSourceDialog } from "./DeleteSourceDialog"
import { EditSourceDialog } from "./EditSourceDialog"
import { materialEntry } from "./own-page"

export function SourcesPage() {
  const { data: sources, isPending, isError } = useSources()
  const [attentionOnly, setAttentionOnly] = useState(false)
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
        {!isPending && !empty && (
          <div className="flex flex-wrap items-center gap-4">
            {/* A list that could not be read may have no source to filter. */}
            {!isError && sources && (
              <AttentionSwitch
                checked={attentionOnly}
                onCheckedChange={setAttentionOnly}
              />
            )}
            {addSourceButton}
          </div>
        )}
      </header>
      <SourceList
        sources={sources}
        isPending={isPending}
        isError={isError}
        attentionOnly={attentionOnly}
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

function AttentionSwitch({
  checked,
  onCheckedChange,
}: {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <Label htmlFor={id}>Needs attention only</Label>
    </div>
  )
}

function SourceList({
  sources,
  isPending,
  isError,
  attentionOnly,
  addSourceButton,
  onEdit,
  onDelete,
}: {
  sources: Source[] | undefined
  isPending: boolean
  isError: boolean
  attentionOnly: boolean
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
  const shown = attentionOnly
    ? sources.filter((source) => attentionReasons(source).length > 0)
    : sources
  if (!shown.length) {
    return <p>No sources need attention.</p>
  }
  return sourceSections(shown).map(({ id, heading, sources }) =>
    heading === null ? (
      <SourceTable
        key={id}
        name="Sources"
        sources={sources}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    ) : (
      <section key={id} className="flex min-w-0 flex-col gap-2">
        <h2 className="min-w-0 font-heading text-lg font-semibold break-words text-strong-foreground">
          {heading}
        </h2>
        <SourceTable
          name={`${heading} sources`}
          sources={sources}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </section>
    )
  )
}

function SourceTable({
  name,
  sources,
  onEdit,
  onDelete,
}: {
  /** What assistive technology calls the table. */
  name: string
  sources: Source[]
  onEdit: (id: string) => void
  onDelete: (source: Source) => void
}) {
  return (
    <Table aria-label={name}>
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

/** Each reason cards need attention, in the order it is shown, with the view listing them. */
const cardReasons: {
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

/** The reasons that apply to the source, in the order they are shown, with the page each leads to. */
function attentionReasons({ id, name, wordsToTriage, cards }: Source) {
  return [
    {
      count: wordsToTriage,
      words: "to triage",
      label: `${name}: ${wordsToTriage} words to triage`,
      href: wordsPagePath(id),
    },
    ...cardReasons.map(({ count, words, view }) => ({
      count: cards[count],
      words,
      label: `${name}: ${cards[count]} ${words} cards`,
      href: cardsPagePath(id, view),
    })),
  ].filter(({ count }) => count > 0)
}

/** One count per reason that applies, linked to the words or cards it counts, or "All clear". */
function Attention({ source }: { source: Source }) {
  const reasons = attentionReasons(source)
  if (!reasons.length) {
    return "All clear"
  }
  return (
    <ul aria-label="Reasons for attention" className="flex gap-2">
      {reasons.map(({ count, words, label, href }) => (
        <li key={words}>
          <AppLink
            href={href}
            aria-label={label}
            className="inline-flex h-8 items-center rounded-lg border px-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:border-ring hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {`${count} ${words}`}
          </AppLink>
        </li>
      ))}
    </ul>
  )
}

/** The actions on one source. */
function SourceActions({
  source,
  onEdit,
  onDelete,
}: {
  source: Source
  onEdit: () => void
  onDelete: () => void
}) {
  const material = materialEntry(source)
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
        {material !== null && (
          <DropdownMenuItem render={<AppLink href={material.path} />}>
            {material.name}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
