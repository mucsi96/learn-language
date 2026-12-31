import { cn } from "cn"
import type { Piece, SourcePage } from "./api"
import { isOnPage, type PlacedArea } from "./areas"
import { ascent, noCard, wordsFor } from "./found-words"
import { PageArea } from "./PageArea"
import { SeveralWords } from "./SeveralWords"
import type { ConfirmedRequest } from "./source-words"
import { useAreaDrag } from "./useAreaDrag"

/**
 * The text of a page, each piece framed and where it is printed. An SVG scales
 * the text together with the page. Of the source's `selected` and `confirmed`
 * areas it shows those on this page, and highlights the words found in them.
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
  confirmed: ConfirmedRequest[]
  offersSelecting: boolean
  onSelect: (area: PlacedArea) => void
  onRemove: (area: PlacedArea) => void
}) {
  const { dragged, handlers } = useAreaDrag(page, (edges) =>
    onSelect({ fileName: page.fileName, page: page.page, edges })
  )
  const confirmedHere = confirmed.map((request) => ({
    ...request,
    areas: request.areas
      .filter((area) => isOnPage(area, page))
      .map(({ edges }) => edges),
  }))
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
      {confirmedHere.flatMap(({ id, areas }) =>
        areas.map((area, index) => (
          <PageArea
            key={`${id} ${index}`}
            page={page}
            area={area}
            state="confirmed"
          />
        ))
      )}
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
 * A piece of text, highlighted when it stands for any of the found `words`. One
 * that stands for several is a button that lists them.
 */
function PrintedPiece({ piece, words }: { piece: Piece; words: string[] }) {
  const { text, x, y, width, size, angle } = piece
  const isFound = words.length > 0
  const isButton = words.length > 1
  const group = {
    transform: `translate(${x} ${y}) rotate(${angle})`,
    className: isButton ? "group cursor-pointer outline-none" : "cursor-auto",
  }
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
          isButton
            ? "fill-warn/20 group-focus-visible:stroke-ring group-focus-visible:stroke-2"
            : "fill-none",
          isFound ? "stroke-warn" : "stroke-border"
        )}
      />
      {/* Squeezed or stretched to its printed width, so columns never overlap in the app's typeface. */}
      <text
        fontSize={size}
        textLength={width}
        lengthAdjust="spacingAndGlyphs"
        {...(isFound &&
          !isButton && { role: "mark", "aria-description": noCard })}
        className={isFound ? "fill-warn-soft" : "fill-foreground"}
      >
        {text}
      </text>
    </>
  )
  return isButton ? (
    <SeveralWords text={text} words={words} {...group}>
      {printed}
    </SeveralWords>
  ) : (
    <g {...group}>{printed}</g>
  )
}
