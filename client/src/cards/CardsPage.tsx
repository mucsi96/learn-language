import { useId, useState, type KeyboardEvent, type MouseEvent } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  cardStates,
  useCards,
  useCompleteCards,
  type CardState,
  type CardSummary,
  type CardView,
} from "./api"
import { lastReviewText } from "./last-review"

/**
 * A source's cards in a table: by default those ready to study, and with
 * `?readiness=draft` only the drafts, so the draft view has its own address.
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
      {/* Keyed by the view, so switching views starts with nothing selected. */}
      <CardList
        key={view}
        sourceId={sourceId}
        view={view}
        labelledBy={headingId}
      />
    </section>
  )
}

/** The view's cards, and which of them the learner has selected. */
function CardList({
  sourceId,
  view,
  labelledBy,
}: {
  sourceId: string
  view: CardView
  labelledBy: string
}) {
  const { data: cards, isPending } = useCards(sourceId, view)
  const [stateFilter, setStateFilter] = useState<StateFilter>("ALL")
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const complete = useCompleteCards(sourceId)

  // The selection only ever holds cards the learner can see.
  function filterBy(filter: StateFilter) {
    setStateFilter(filter)
    setSelected(new Set())
  }

  if (isPending) {
    return <Spinner aria-label="Loading cards" className="size-6 self-center" />
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (!cards) return null

  const shown =
    stateFilter === "ALL"
      ? cards
      : cards.filter((card) => card.state === stateFilter)
  const selectedCards = shown.filter((card) => selected.has(card.id))
  const selectedDrafts = selectedCards
    .filter((card) => card.readiness === "DRAFT")
    .map((card) => card.id)

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <StateFilterSelect value={stateFilter} onChange={filterBy} />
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

type StateFilter = "ALL" | CardState

const stateFilters: { value: StateFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  ...cardStates.map((state) => ({ value: state, label: state })),
]

function StateFilterSelect({
  value,
  onChange,
}: {
  value: StateFilter
  onChange: (filter: StateFilter) => void
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id}>State</Label>
      <Select
        items={stateFilters}
        value={value}
        onValueChange={(filter) => {
          if (filter) onChange(filter)
        }}
      >
        <SelectTrigger id={id} aria-label="Filter by state" className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {stateFilters.map((filter) => (
            <SelectItem key={filter.value} value={filter.value}>
              {filter.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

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
          <TableHead>ID</TableHead>
          <TableHead>Readiness</TableHead>
          <TableHead>State</TableHead>
          <ExplainedHead
            name="Stability"
            explanation="Memory stability in days — how long until the recall probability drops to 90%. Higher means stronger memory."
          />
          <ExplainedHead
            name="Reps"
            explanation="Total number of successful reviews for this card."
          />
          <ExplainedHead
            name="Lapses"
            explanation="Number of times this card was forgotten after previously being learned. High lapses indicate a leech card."
          />
          <TableHead>Streak</TableHead>
          <TableHead>Last review</TableHead>
          <TableHead>Score</TableHead>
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
 * A column header that explains itself when pointed at or focused. The tooltip
 * is only visual, so the button carries the explanation for assistive technology.
 */
function ExplainedHead({
  name,
  explanation,
}: {
  name: string
  explanation: string
}) {
  return (
    <TableHead className="p-0">
      <Tooltip>
        <TooltipTrigger
          aria-description={explanation}
          className="h-12 w-full cursor-help px-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {name}
        </TooltipTrigger>
        <TooltipContent>{explanation}</TooltipContent>
      </Tooltip>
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
      <TableCell>{card.readiness}</TableCell>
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
