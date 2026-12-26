import { type CSSProperties, useState } from "react"
import { cn } from "@/lib/utils"

const colors = ["bg-primary", "bg-success", "bg-warn", "bg-destructive"]
const pieceCount = 80

/** A number from `min` up to `max`. */
const between = (min: number, max: number) => min + Math.random() * (max - min)

/** One piece of confetti: its colour, and its random place, size, turn and pace. */
function randomPiece(index: number): { color: string; style: CSSProperties } {
  return {
    color: colors[index % colors.length],
    style: {
      left: `${between(0, 98)}%`,
      width: between(6, 10),
      height: between(8, 14),
      rotate: `${between(0, 360)}deg`,
      // Every piece has landed after 4.5 s, when the layer starts to fade out.
      animationDelay: `${between(0, 1.5)}s`,
      animationDuration: `${between(2, 3)}s`,
      "--confetti-drift": `${between(-4, 4)}rem`,
      "--confetti-spin": `${between(-3, 3)}turn`,
      "--confetti-rest": `${between(0, 98)}%`,
    } as CSSProperties,
  }
}

/**
 * Confetti that falls once over the whole visible page and removes itself
 * within 5 seconds. It is decoration only: it lets clicks through and is hidden
 * from assistive technology. With reduced motion the pieces stand still, spread
 * over the page, until they fade.
 */
export function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: pieceCount }, (_, index) => randomPiece(index))
  )
  const [finished, setFinished] = useState(false)
  if (finished) return null
  return (
    <div
      role="img"
      aria-label="Confetti"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 animate-confetti-fade overflow-hidden"
      onAnimationEnd={(event) => {
        // The pieces' own animations end here too, as events bubble.
        if (event.target === event.currentTarget) setFinished(true)
      }}
    >
      {pieces.map(({ color, style }, index) => (
        <span
          key={index}
          style={style}
          className={cn(
            "absolute -top-6 animate-confetti-fall rounded-[1px] motion-reduce:top-(--confetti-rest) motion-reduce:animate-none",
            color
          )}
        />
      ))}
    </div>
  )
}
