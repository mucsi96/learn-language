import { cn } from "cn"
import { cardStateLook } from "@/lib/card-states"

/** Legacy `app-state` with a count: a pill in the state's colour, titled with its name. */
export function StateChip({ state, count }: { state: string; count: number }) {
  const { name, className } = cardStateLook(state)
  // Legacy's 24px content-box minimum plus its 8px paddings: 40px wide at least.
  return (
    <span
      title={name}
      className={cn(
        "inline-flex h-6 min-w-10 items-center justify-center rounded-2xl px-2 text-[0.9rem] font-medium text-card-state-foreground",
        className
      )}
    >
      {count}
    </span>
  )
}
