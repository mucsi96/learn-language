import { Fragment, type ReactNode, useId } from "react"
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
import type { IntroducedCard, IntroducedText } from "./api"

/**
 * The session's new `cards` to read before studying, front and back side by
 * side. Nothing can be graded here; `onContinue` goes on to studying. It fills
 * the page, and only the table scrolls, so all else stays in view; on a screen
 * too low for that the page scrolls too.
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
    <div className="mx-auto flex h-full min-h-96 max-w-300 flex-col gap-4 p-4">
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
      {/* Focusable, so the keyboard can scroll it. */}
      <section
        aria-label="New cards preview"
        tabIndex={0}
        className="overflow-y-auto rounded-xl border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {/* Fixed columns keep the table as wide as the page whatever it holds. */}
        <Table aria-labelledby={tableNameId} className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-normal">
                German / Front
              </TableHead>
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
      </section>
      <Button size="lg" className="self-center" onClick={onContinue}>
        Continue to study
      </Button>
    </div>
  )
}

function CardRow({ card }: { card: IntroducedCard }) {
  switch (card.type) {
    case "SIMPLE":
      return (
        <Row
          front={<Markdown>{card.frontText}</Markdown>}
          back={<Markdown>{card.backText}</Markdown>}
        />
      )
    case "VOCABULARY": {
      const { word, hungarian, english, examples } = card
      return (
        <TextsRow
          word={{ german: word, hungarian, english }}
          sentences={examples}
        />
      )
    }
    case "SPEECH":
    case "GRAMMAR":
      // A grammar sentence keeps its brackets: they show the words to practise.
      return <TextsRow sentences={card.examples} />
  }
}

/**
 * The row of a card made of German texts: its word, if it has one, standing
 * out, and its sentences, facing the translations they have in the same order.
 */
function TextsRow({
  word,
  sentences,
}: {
  word?: IntroducedText
  sentences: IntroducedText[]
}) {
  const texts = word ? [word, ...sentences] : sentences
  return (
    <Row
      front={
        <div className="flex flex-col gap-2">
          {word && (
            <p lang="de" className="text-lg font-semibold">
              {word.german}
            </p>
          )}
          {sentences.map(({ german }, index) => (
            <p key={index} lang="de">
              {german}
            </p>
          ))}
        </div>
      }
      back={
        <div className="flex flex-col gap-2">
          {texts.map(({ hungarian, english }, index) => (
            <Fragment key={index}>
              {hungarian && <p lang="hu">{hungarian}</p>}
              {english && (
                <p lang="en" className="text-muted-foreground">
                  {english}
                </p>
              )}
            </Fragment>
          ))}
        </div>
      }
    />
  )
}

/** A card's row: its two sides, long texts wrapping inside their column. */
function Row({ front, back }: { front: ReactNode; back: ReactNode }) {
  return (
    <TableRow>
      <TableCell className="align-top break-words whitespace-normal">
        {front}
      </TableCell>
      <TableCell className="align-top break-words whitespace-normal">
        {back}
      </TableCell>
    </TableRow>
  )
}
