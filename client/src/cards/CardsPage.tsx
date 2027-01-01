import { useId, useState, type KeyboardEvent, type MouseEvent } from "react"
import { cn } from "cn"
import { SortableHead } from "@/components/sortable-head"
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
import { navigate, useSearch, useVisit } from "@/lib/location"
import { nextSorting, sortRows, type Sorting } from "@/lib/sorting"
import { pageTitle } from "@/lib/title"
import {
  cardPagePath,
  cardViewFrom,
  returnAfterDelete,
  useCards,
  type CardSummary,
  type CardView,
} from "./api"
import { CardFilterBar } from "./CardFilterBar"
import {
  isInView,
  matchesFilters,
  readinessLabels,
  startingFilters,
  type CardFilters,
} from "./card-filters"
import { sortValues, type SortColumn } from "./card-sorting"
import { lastReviewText } from "./last-review"
import { SelectionActions } from "./SelectionActions"

/** A source's cards in a table, starting with those of the view and narrowed down by filters. */
export function CardsPage({ sourceId }: { sourceId: string }) {
  const view = cardViewFrom(useSearch())
  const visit = useVisit()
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
      {/* Keyed by visit and view, so following a link here, even to the view
          shown, or going back to another view starts filters and selection afresh. */}
      <CardList
        key={`${visit}/${view}`}
        sourceId={sourceId}
        view={view}
        labelledBy={headingId}
      />
    </section>
  )
}

/** The view's cards that match the filters, and which of them the learner has selected. */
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
  const [sorting, setSorting] = useState<Sorting<SortColumn>>(null)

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

  // In the order given, until the learner sorts them by a column.
  const shown = sortRows(
    cards
      .filter((card) => isInView(view, card))
      .filter((card) => matchesFilters(card, filters)),
    sorting,
    sortValues
  )

  return (
    <>
      <CardFilterBar filters={filters} onChange={filterBy} />
      <SelectionActions
        sourceId={sourceId}
        cards={shown.filter((card) => selected.has(card.id))}
        onDone={() => setSelected(new Set())}
      />
      <CardTable
        sourceId={sourceId}
        cards={shown}
        sorting={sorting}
        onSort={(column) => setSorting(nextSorting(sorting, column))}
        selected={selected}
        onSelect={setSelected}
        labelledBy={labelledBy}
      />
    </>
  )
}

/** The cards in the order given, which a click on a column's header changes. */
function CardTable({
  sourceId,
  cards,
  sorting,
  onSort,
  selected,
  onSelect,
  labelledBy,
}: {
  sourceId: string
  cards: CardSummary[]
  sorting: Sorting<SortColumn>
  onSort: (column: SortColumn) => void
  selected: ReadonlySet<string>
  onSelect: (selected: ReadonlySet<string>) => void
  labelledBy: string
}) {
  const selectedCount = cards.filter((card) => selected.has(card.id)).length
  const allSelected = cards.length > 0 && selectedCount === cards.length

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
            onSort={onSort}
          />
          <TableHead>Readiness</TableHead>
          <SortableHead
            name="State"
            column="state"
            sorting={sorting}
            onSort={onSort}
          />
          <SortableHead
            name="Stability"
            column="stability"
            sorting={sorting}
            onSort={onSort}
            explanation="Memory stability in days — how long until the recall probability drops to 90%. Higher means stronger memory."
          />
          <SortableHead
            name="Reps"
            column="reps"
            sorting={sorting}
            onSort={onSort}
            explanation="Total number of successful reviews for this card."
          />
          <SortableHead
            name="Lapses"
            column="lapses"
            sorting={sorting}
            onSort={onSort}
            explanation="Number of times this card was forgotten after previously being learned. High lapses indicate a leech card."
          />
          <SortableHead
            name="Streak"
            column="streak"
            sorting={sorting}
            onSort={onSort}
          />
          <SortableHead
            name="Last review"
            column="lastReview"
            sorting={sorting}
            onSort={onSort}
          />
          <SortableHead
            name="Score"
            column="score"
            sorting={sorting}
            onSort={onSort}
          />
        </TableRow>
      </TableHeader>
      <TableBody>
        {cards.map((card) => (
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
 * Scrolls a focused row or checkbox to below the actions for the selected
 * cards, which stay at the top of the screen; as high as `SelectionActions`.
 */
const belowActions =
  "scroll-mt-[calc(env(safe-area-inset-top)+--spacing(26))] sm:scroll-mt-[calc(env(safe-area-inset-top)+--spacing(14))]"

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

  function open() {
    navigate(cardPagePath(sourceId, card.id), { state: returnAfterDelete })
  }

  function openOnEnter(event: KeyboardEvent<HTMLTableRowElement>) {
    if (event.key === "Enter" && event.target === event.currentTarget) open()
  }

  return (
    <TableRow
      data-state={selected ? "selected" : undefined}
      tabIndex={opens ? 0 : undefined}
      className={cn(
        belowActions,
        opens &&
          "cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      )}
      onClick={opens ? open : undefined}
      onKeyDown={opens ? openOnEnter : undefined}
    >
      <TableCell onClick={stopPropagation}>
        <Checkbox
          aria-label="Select card"
          className={belowActions}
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
