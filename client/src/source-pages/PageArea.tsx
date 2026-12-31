import { cn } from "cn"
import type { SourcePage } from "./api"
import type { Area } from "./areas"

/** An area still being dragged, one selected as the `number`th, or one whose words are found. */
type AreaState =
  | { state: "dragged" }
  | { state: "selected"; number: number }
  | { state: "confirmed" }

/** The outline of an area over its page, which stays usable below it. */
export function PageArea({
  page,
  area,
  ...props
}: { page: SourcePage; area: Area } & AreaState) {
  const percent = (length: number, whole: number) =>
    `${(100 * length) / whole}%`
  return (
    <section
      aria-label={nameOf(props)}
      aria-hidden={props.state === "dragged" || undefined}
      className={cn(
        "pointer-events-none absolute border-2",
        props.state === "dragged" && "border-dashed border-ring",
        props.state === "selected" && "border-ring bg-ring/10",
        props.state === "confirmed" && "border-muted-foreground"
      )}
      // In proportion to the page, so an area follows its size.
      style={{
        left: percent(area.left, page.width),
        top: percent(area.top, page.height),
        width: percent(area.right - area.left, page.width),
        height: percent(area.bottom - area.top, page.height),
      }}
    >
      {props.state === "selected" && (
        // Mostly outside the area, so it covers no text in it.
        <span className="absolute -top-5 -left-5 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground">
          {props.number}
        </span>
      )}
    </section>
  )
}

function nameOf(area: AreaState): string | undefined {
  switch (area.state) {
    case "dragged":
      return undefined
    case "selected":
      return `Selected area ${area.number}`
    case "confirmed":
      return "Extracted region"
  }
}
