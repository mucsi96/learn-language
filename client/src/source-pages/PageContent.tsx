import { cn } from "cn"
import type { Piece, SourcePage } from "./api"
import { ascent, noCard, wordsFor } from "./found-words"
import { PageArea } from "./PageArea"
import { SelectionBar } from "./SelectionBar"
import { SeveralWords } from "./SeveralWords"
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
              words={wordsFor(piece, confirmed)}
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
