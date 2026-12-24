import { useId } from "react"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { pageTitle } from "@/lib/title"
import { useCards, type CardSummary } from "./api"

/** A source's cards that are ready to study, in a table. */
export function CardsPage({ sourceId }: { sourceId: string }) {
  const { data: cards, isPending } = useCards(sourceId, "ready")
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
      {isPending ? (
        <Spinner aria-label="Loading cards" className="size-6 self-center" />
      ) : (
        // The failure is reported as a notification; an unread list is not an empty one.
        cards && <CardTable cards={cards} labelledBy={headingId} />
      )}
    </section>
  )
}

function CardTable({
  cards,
  labelledBy,
}: {
  cards: CardSummary[]
  labelledBy: string
}) {
  return (
    <Table aria-labelledby={labelledBy}>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
          <TableHead>Readiness</TableHead>
          <TableHead>State</TableHead>
          <TableHead>Reps</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cards.map((card) => (
          <TableRow key={card.id}>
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
