import type { Piece, SourcePage } from "./api"

/**
 * The text of a page, each piece framed and where it is printed. An SVG scales
 * the text together with the page.
 */
export function PageContent({ page }: { page: SourcePage }) {
  return (
    <section aria-label="Page content" className="border bg-card">
      <svg
        viewBox={`0 0 ${page.width} ${page.height}`}
        className="block h-auto w-full"
      >
        {page.pieces.map((piece, index) => (
          <PrintedPiece key={index} piece={piece} />
        ))}
      </svg>
    </section>
  )
}

/** How far the frame reaches above and below the baseline, in font sizes. */
const ascent = 0.95
const descent = 0.3
/** The space between the text and the frame's sides, in font sizes. */
const padding = 0.2

function PrintedPiece({ piece }: { piece: Piece }) {
  const { text, x, y, width, size, angle } = piece
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect
        x={-padding * size}
        y={-ascent * size}
        width={width + 2 * padding * size}
        height={(ascent + descent) * size}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-border"
      />
      {/* Squeezed or stretched to its printed width, so columns never overlap in the app's typeface. */}
      <text
        fontSize={size}
        textLength={width}
        lengthAdjust="spacingAndGlyphs"
        className="fill-foreground"
      >
        {text}
      </text>
    </g>
  )
}
