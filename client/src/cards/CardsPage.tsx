import { useId, useState } from "react"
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
import { useSearch } from "@/lib/location"
import { pageTitle } from "@/lib/title"
import { useCards, type CardSummary, type CardView } from "./api"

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
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())

  if (isPending) {
    return <Spinner aria-label="Loading cards" className="size-6 self-center" />
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (!cards) return null

  return (
    <CardTable
      cards={cards}
      selected={selected}
      onSelect={setSelected}
      labelledBy={labelledBy}
    />
  )
}

function CardTable({
  cards,
  selected,
  onSelect,
  labelledBy,
}: {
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
          <TableHead>Reps</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cards.map((card) => (
          <TableRow
            key={card.id}
            data-state={selected.has(card.id) ? "selected" : undefined}
          >
            <TableCell>
              <Checkbox
                aria-label="Select card"
                checked={selected.has(card.id)}
                onCheckedChange={(checked) => toggle(card.id, checked)}
              />
            </TableCell>
            {/* A long identifier wraps, and a table still wider than the screen scrolls inside itself. */}
            <TableCell className="break-words whitespace-normal">
              {card.id}
            </TableCell>
            <TableCell>{card.readiness}</TableCell>
            <TableCell>{card.state}</TableCell>
            <TableCell>{card.reps}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
