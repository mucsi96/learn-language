import { useId } from "react"
import { Markdown } from "@/components/markdown"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { IntroducedCard } from "./api"

/**
 * The session's new `cards` to read before studying, front and back side by
 * side. Nothing can be graded here; `onContinue` goes on to studying.
 */
export function NewCardsPreview({
  cards,
  onContinue,
}: {
  cards: IntroducedCard[]
  onContinue: () => void
}) {
  const tableNameId = useId()
  return (
    <div className="mx-auto flex max-w-300 flex-col gap-4 p-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Meet your new cards
        </h1>
        <p className="text-muted-foreground">
          Read both sides before you begin. These are the new cards in today's
          study queue.
        </p>
      </div>
      <h2
        id={tableNameId}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        {`Today's new cards (${cards.length})`}
      </h2>
      {/* Fixed columns keep the table as wide as the page whatever it holds. */}
      <Table aria-labelledby={tableNameId} className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="whitespace-normal">German / Front</TableHead>
            <TableHead className="whitespace-normal">
              Translation / Back
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cards.map((card) => (
            <CardRow key={card.id} card={card} />
          ))}
        </TableBody>
      </Table>
      <Button size="lg" className="self-center" onClick={onContinue}>
        Continue to study
      </Button>
    </div>
  )
}

function CardRow({ card }: { card: IntroducedCard }) {
  return (
    <TableRow>
      <TableCell className="align-top whitespace-normal">
        <Markdown>{card.frontText}</Markdown>
      </TableCell>
      <TableCell className="align-top whitespace-normal">
        <Markdown>{card.backText}</Markdown>
      </TableCell>
    </TableRow>
  )
}
