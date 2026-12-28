import { useId, useState, type KeyboardEvent, type MouseEvent } from "react"
import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { navigate, useSearch } from "@/lib/location"
import { pageTitle } from "@/lib/title"
import {
  cardPagePath,
  useCards,
  useCompleteCards,
  type CardSummary,
  type CardView,
} from "./api"
import { CardFilterBar } from "./CardFilterBar"
import {
  matchesFilters,
  readinessLabels,
  startingFilters,
  type CardFilters,
} from "./card-filters"
import {
  nextSorting,
  sortCards,
  type SortColumn,
  type Sorting,
} from "./card-sorting"
import { lastReviewText } from "./last-review"

/**
 * A source's cards in a table, narrowed down by filters. With
 * `?readiness=draft` it starts with only the drafts, so the draft view has its
 * own address.
 */
export function CardsPage({ sourceId }: { sourceId: string }) {
  const view: CardView =
    new URLSearchParams(useSearch()).get("readiness") === "draft"
      ? "draft"
      : "ready"
  const headingId = useId()

  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle("Cards")}</title>
      <h1
        id={headingId}
        className="font-heading text-2xl font-semibold text-strong-foreground"
      >
        Cards
      </h1>
      {/* Keyed by the view, so switching views starts its filters and selection afresh. */}
      <CardList
        key={view}
        sourceId={sourceId}
        view={view}
        labelledBy={headingId}
      />
    </section>
  )
}

/** The source's cards that match the filters, and which of them the learner has selected. */
function CardList({
  sourceId,
  view,
  labelledBy,
}: {
  sourceId: string
  view: CardView
  labelledBy: string
}) {
  const { data: cards, isPending } = useCards(sourceId)
  const [filters, setFilters] = useState(() => startingFilters(view))
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const complete = useCompleteCards(sourceId)

  // The selection only ever holds cards the learner can see.
  function filterBy(filters: CardFilters) {
    setFilters(filters)
    setSelected(new Set())
  }

  if (isPending) {
    return <Spinner aria-label="Loading cards" className="size-6 self-center" />
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (!cards) return null

  const shown = cards.filter((card) => matchesFilters(card, filters))
  const selectedCards = shown.filter((card) => selected.has(card.id))
  const selectedDrafts = selectedCards
    .filter((card) => card.readiness === "DRAFT")
    .map((card) => card.id)

  return (
    <>
      <CardFilterBar filters={filters} onChange={filterBy} />
      {/* As high as its button even without one, so selecting a card never moves the table. */}
      <div className="flex min-h-10 items-center">
        {selectedDrafts.length > 0 && (
          <Button
            aria-label="Complete draft cards"
            disabled={complete.isPending}
            onClick={() =>
              complete.mutate(selectedDrafts, {
                onSettled: () => setSelected(new Set()),
              })
            }
          >
            Complete {selectedCards.length} cards
          </Button>
        )}
      </div>
      <CardTable
        sourceId={sourceId}
        cards={shown}
        selected={selected}
        onSelect={setSelected}
        labelledBy={labelledBy}
      />
    </>
  )
}

/** The cards in the order given, until the learner sorts them by a column. */
function CardTable({
  sourceId,
  cards,
  selected,
  onSelect,
  labelledBy,
}: {
  sourceId: string
  cards: CardSummary[]
  selected: ReadonlySet<string>
  onSelect: (selected: ReadonlySet<string>) => void
  labelledBy: string
}) {
  const [sorting, setSorting] = useState<Sorting>(null)
  const selectedCount = cards.filter((card) => selected.has(card.id)).length
  const allSelected = cards.length > 0 && selectedCount === cards.length

  function sortBy(column: SortColumn) {
    setSorting(nextSorting(sorting, column))
  }

  function toggleAll() {
    onSelect(
      selectedCount > 0 ? new Set() : new Set(cards.map((card) => card.id))
    )
  }

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(id)
    else next.delete(id)
    onSelect(next)
  }

  return (
    <Table aria-labelledby={labelledBy}>
      <TableHeader>
        <TableRow>
          {/* The column has no header text; its checkbox carries the name. */}
          <TableHead className="w-10">
            <Checkbox
              aria-label={`Select all ${cards.length} cards`}
              checked={allSelected}
              indeterminate={selectedCount > 0 && !allSelected}
              onCheckedChange={toggleAll}
            />
          </TableHead>
          <SortableHead
            name="ID"
            column="id"
            sorting={sorting}
            onSort={sortBy}
          />
          <TableHead>Readiness</TableHead>
          <SortableHead
            name="State"
            column="state"
            sorting={sorting}
            onSort={sortBy}
          />
          <SortableHead
            name="Stability"
            column="stability"
            sorting={sorting}
            onSort={sortBy}
            explanation="Memory stability in days — how long until the recall probability drops to 90%. Higher means stronger memory."
          />
          <SortableHead
            name="Reps"
            column="reps"
            sorting={sorting}
            onSort={sortBy}
            explanation="Total number of successful reviews for this card."
          />
          <SortableHead
            name="Lapses"
            column="lapses"
            sorting={sorting}
            onSort={sortBy}
            explanation="Number of times this card was forgotten after previously being learned. High lapses indicate a leech card."
          />
          <SortableHead
            name="Streak"
            column="streak"
            sorting={sorting}
            onSort={sortBy}
          />
          <SortableHead
            name="Last review"
            column="lastReview"
            sorting={sorting}
            onSort={sortBy}
          />
          <SortableHead
            name="Score"
            column="score"
            sorting={sorting}
            onSort={sortBy}
          />
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortCards(cards, sorting).map((card) => (
          <CardRow
            key={card.id}
            card={card}
            sourceId={sourceId}
            selected={selected.has(card.id)}
            onSelect={(checked) => toggle(card.id, checked)}
          />
        ))}
      </TableBody>
    </Table>
  )
}

/**
 * A column header that sorts the table when clicked. With an explanation it
 * also explains itself when pointed at or focused. The tooltip is only visual,
 * so the button carries the explanation for assistive technology.
 */
function SortableHead({
  name,
  column,
  sorting,
  onSort,
  explanation,
}: {
  name: string
  column: SortColumn
  sorting: Sorting
  onSort: (column: SortColumn) => void
  explanation?: string
}) {
  const direction = sorting?.column === column ? sorting.direction : undefined
  const button = (
    <button
      type="button"
      className="flex h-12 w-full cursor-pointer items-center gap-1 px-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      onClick={() => onSort(column)}
    >
      {name}
      {/* Takes its space even while hidden, so sorting never changes the column widths. */}
      <HugeiconsIcon
        icon={direction === "descending" ? ArrowDown01Icon : ArrowUp01Icon}
        strokeWidth={2}
        aria-hidden
        className={cn("size-4 shrink-0", !direction && "invisible")}
      />
    </button>
  )

  return (
    <TableHead className="p-0" aria-sort={direction}>
      {explanation ? (
        <Tooltip>
          {/* Stays open on a click, while the learner goes through the directions. */}
          <TooltipTrigger
            closeOnClick={false}
            aria-description={explanation}
            render={button}
          />
          <TooltipContent>{explanation}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
    </TableHead>
  )
}

/**
 * A card's row. A card that is not a draft opens its Edit Card page when its
 * row is clicked or, focused, Enter is pressed; its ID cell stays selectable
 * and its checkbox only selects it.
 */
function CardRow({
  card,
  sourceId,
  selected,
  onSelect,
}: {
  card: CardSummary
  sourceId: string
  selected: boolean
  onSelect: (checked: boolean) => void
}) {
  const opens = card.readiness !== "DRAFT"

  // The Edit Card page goes back here after deleting the card.
  function open() {
    navigate(cardPagePath(sourceId, card.id), {
      state: { fromCardsPage: true },
    })
  }

  function openOnEnter(event: KeyboardEvent<HTMLTableRowElement>) {
    if (event.key === "Enter" && event.target === event.currentTarget) open()
  }

  return (
    <TableRow
      data-state={selected ? "selected" : undefined}
      tabIndex={opens ? 0 : undefined}
      className={
        opens
          ? "cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          : undefined
      }
      onClick={opens ? open : undefined}
      onKeyDown={opens ? openOnEnter : undefined}
    >
      <TableCell onClick={stopPropagation}>
        <Checkbox
          aria-label="Select card"
          checked={selected}
          onCheckedChange={onSelect}
        />
      </TableCell>
      {/* A long identifier wraps, and a table still wider than the screen scrolls inside itself. */}
      <TableCell
        className="cursor-text break-words whitespace-normal"
        onClick={stopPropagation}
      >
        {card.id}
      </TableCell>
      <TableCell>{readinessLabels[card.readiness]}</TableCell>
      <TableCell>{card.state}</TableCell>
      <TableCell>{Math.round(card.stability)}d</TableCell>
      <TableCell>{card.reps}</TableCell>
      <TableCell>{card.lapses}</TableCell>
      <TableCell>{card.streak}</TableCell>
      <TableCell>
        {card.lastReviewDaysAgo !== null &&
          lastReviewText(card.lastReviewDaysAgo)}
      </TableCell>
      <TableCell>{card.score !== null && `${card.score}%`}</TableCell>
    </TableRow>
  )
}

function stopPropagation(event: MouseEvent) {
  event.stopPropagation()
}
