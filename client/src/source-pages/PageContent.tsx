import { cn } from "cn"
import type { Piece, SourcePage } from "./api"
import { ascent, wordsFor } from "./found-words"
import { PageArea } from "./PageArea"
import { SelectionBar } from "./SelectionBar"
import { useAreaDrag } from "./useAreaDrag"
import { usePageWords } from "./usePageWords"

/**
 * The text of a page, each piece framed and where it is printed. An SVG scales
 * the text together with the page. With `offersSelecting` the learner can drag
 * areas over it and have the words in them found, which are then highlighted.
 */
export function PageContent({
  sourceId,
  page,
  offersSelecting,
}: {
  sourceId: string
  page: SourcePage
  offersSelecting: boolean
}) {
  const { selected, confirmed, select, remove, cancel, confirm } = usePageWords(
    sourceId,
    page
  )
  const { dragged, handlers } = useAreaDrag(page, select)
  return (
    <>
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
              isFound={wordsFor(piece, confirmed).length > 0}
            />
          ))}
        </svg>
        {confirmed.flatMap(({ id, areas }) =>
          areas.map((area, index) => (
            <PageArea
              key={`${id} ${index}`}
              page={page}
              area={area}
              state="confirmed"
            />
          ))
        )}
        {selected.map((area, index) => (
          <PageArea
            key={index}
            page={page}
            area={area}
            state="selected"
            number={index + 1}
            onRemove={() => remove(area)}
          />
        ))}
        {dragged && <PageArea page={page} area={dragged} state="dragged" />}
      </section>
      <SelectionBar
        selectedCount={selected.length}
        isFinding={confirmed.some(({ words }) => words === null)}
        onCancel={cancel}
        onConfirm={confirm}
      />
    </>
  )
}

/** How far the frame reaches below the baseline, in font sizes. */
const descent = 0.3
/** The space between the text and the frame's sides, in font sizes. */
const padding = 0.2

/** A piece of text. One that stands for a found word is highlighted. */
function PrintedPiece({ piece, isFound }: { piece: Piece; isFound: boolean }) {
  const { text, x, y, width, size, angle } = piece
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${angle})`}
      className="cursor-auto"
    >
      <rect
        x={-padding * size}
        y={-ascent * size}
        width={width + 2 * padding * size}
        height={(ascent + descent) * size}
        vectorEffect="non-scaling-stroke"
        // Also where it is not painted, so a drag from inside the frame starts on the text.
        pointerEvents="all"
        className={cn("fill-none", isFound ? "stroke-warn" : "stroke-border")}
      />
      {/* Squeezed or stretched to its printed width, so columns never overlap in the app's typeface. */}
      <text
        fontSize={size}
        textLength={width}
        lengthAdjust="spacingAndGlyphs"
        {...(isFound && {
          role: "mark",
          "aria-description": "Card does not exist",
        })}
        className={isFound ? "fill-warn-soft" : "fill-foreground"}
      >
        {text}
      </text>
    </g>
  )
}
