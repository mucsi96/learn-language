import { cn } from "cn"
import { cardPagePath, returnAfterDelete } from "@/cards/api"
import { AppLink } from "@/components/nav-link"
import type { Piece, SourcePage } from "./api"
import { coverSamePart, isOnPage, type PlacedArea } from "./areas"
import {
  ascent,
  statusDescriptions,
  statusOf,
  textsIn,
  wordsFor,
  type WordStatus,
  type WordWithCard,
} from "./found-words"
import { PageArea } from "./PageArea"
import { SeveralWords } from "./SeveralWords"
import { useAreaDrag } from "./useAreaDrag"
import type { ShownRequest } from "./useSourceWords"

/**
 * The text of a page, each piece framed and where it is printed. An SVG scales
 * the text together with the page. Of the source's `selected` and `confirmed`
 * areas it shows those on this page, and highlights the words found in them. The
 * areas remembered on the page are only outlined.
 * With `offersSelecting` the learner can drag further areas over it.
 */
export function PageContent({
  page,
  selected,
  confirmed,
  offersSelecting,
  onSelect,
  onRemove,
}: {
  page: SourcePage
  selected: PlacedArea[]
  confirmed: ShownRequest[]
  offersSelecting: boolean
  onSelect: (area: PlacedArea) => void
  onRemove: (area: PlacedArea) => void
}) {
  const { dragged, handlers } = useAreaDrag(page, (edges) =>
    onSelect({
      fileName: page.fileName,
      page: page.page,
      edges,
      texts: textsIn(edges, page.pieces),
    })
  )
  const confirmedHere = confirmed.map((request) => ({
    ...request,
    areas: request.areas
      .filter((area) => isOnPage(area, page))
      .map(({ edges }) => edges),
  }))
  const extracted = [
    ...page.rememberedAreas,
    // One that is remembered by now is already among them.
    ...confirmedHere
      .flatMap(({ areas }) => areas)
      .filter(
        (area) =>
          !page.rememberedAreas.some((other) => coverSamePart(area, other))
      ),
  ]
  const selectedHere = selected
    // Numbered across all pages of the source.
    .map((area, index) => ({ area, number: index + 1 }))
    .filter(({ area }) => isOnPage(area, page))
  return (
    <section aria-label="Page content" className="relative border bg-card">
      <svg
        viewBox={`0 0 ${page.width} ${page.height}`}
        className={cn(
          "block h-auto w-full",
          offersSelecting && "cursor-crosshair",
          dragged && "select-none"
        )}
        {...(offersSelecting && handlers)}
      >
        {page.pieces.map((piece, index) => (
          <PrintedPiece
            key={index}
            piece={piece}
            words={wordsFor(piece, confirmedHere)}
          />
        ))}
      </svg>
      {extracted.map((area, index) => (
        <PageArea key={index} page={page} area={area} state="extracted" />
      ))}
      {selectedHere.map(({ area, number }) => (
        <PageArea
          key={number}
          page={page}
          area={area.edges}
          state="selected"
          number={number}
          onRemove={() => onRemove(area)}
        />
      ))}
      {dragged && <PageArea page={page} area={dragged} state="dragged" />}
    </section>
  )
}

/** How far the frame reaches below the baseline, in font sizes. */
const descent = 0.3
/** The space between the text and the frame's sides, in font sizes. */
const padding = 0.2

/**
 * The colours of a piece by the status of its words. The frame is filled when
 * the piece can be clicked, and always for a possible duplicate.
 */
const coloursOf: Record<
  WordStatus,
  { frame: string; filled: string; text: string }
> = {
  card: {
    frame: "stroke-success-soft",
    filled: "fill-success/20",
    text: "fill-success-soft",
  },
  new: {
    frame: "stroke-warn",
    filled: "fill-warn/20",
    text: "fill-warn-soft",
  },
  // The only solid frame, so that it stands out from the other words without a card.
  duplicate: {
    frame: "stroke-warn",
    filled: "fill-warn",
    text: "fill-warn-foreground",
  },
  // The dashes tell it apart without its colour.
  failed: {
    frame: "stroke-destructive [stroke-dasharray:4_3]",
    filled: "fill-destructive/20",
    text: "fill-destructive-soft",
  },
}
/** The colours of a piece that stands for no found word. */
const plain = { frame: "stroke-border", filled: "", text: "fill-foreground" }

/**
 * A piece of text, highlighted when it stands for any of the found `words`. One
 * that stands for several is a button that lists them, and one that stands for a
 * single word with a card is a link to it.
 */
function PrintedPiece({
  piece,
  words,
}: {
  piece: Piece
  words: WordWithCard[]
}) {
  const { text, x, y, width, size, angle } = piece
  const status = words.length > 0 ? statusOf(words) : undefined
  const colours = status ? coloursOf[status] : plain
  const isClickable = words.length > 1 || status === "card"
  const isFilled = isClickable || status === "duplicate"
  const transform = `translate(${x} ${y}) rotate(${angle})`
  const clickable = "group cursor-pointer outline-none"
  const printed = (
    <>
      <rect
        x={-padding * size}
        y={-ascent * size}
        width={width + 2 * padding * size}
        height={(ascent + descent) * size}
        vectorEffect="non-scaling-stroke"
        // Also where it is not painted, so a drag from inside the frame starts on the text.
        pointerEvents="all"
        className={cn(
          colours.frame,
          isFilled ? colours.filled : "fill-none",
          isClickable &&
            "group-focus-visible:stroke-ring group-focus-visible:stroke-2"
        )}
      />
      {/* Squeezed or stretched to its printed width, so columns never overlap in the app's typeface. */}
      <text
        fontSize={size}
        textLength={width}
        lengthAdjust="spacingAndGlyphs"
        {...(status &&
          !isClickable && {
            role: "mark",
            "aria-description": statusDescriptions[status],
          })}
        className={colours.text}
      >
        {text}
      </text>
    </>
  )
  if (words.length > 1) {
    return (
      <SeveralWords
        text={text}
        words={words}
        transform={transform}
        className={clickable}
      >
        {printed}
      </SeveralWords>
    )
  }
  const card = words[0]?.card
  return (
    <g transform={transform} className="cursor-auto">
      {card ? (
        <AppLink
          href={cardPagePath(card.sourceId, card.id)}
          state={returnAfterDelete}
          aria-description={statusDescriptions.card}
          className={clickable}
        >
          {printed}
        </AppLink>
      ) : (
        printed
      )}
    </g>
  )
}
