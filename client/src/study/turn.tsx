import { createContext, use, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { useUserInfo } from "@/profile/api"
import { firstName } from "@/profile/user"
import type { Turn } from "./api"

/** The header element the turn indicator shows in, and how it registers. */
const TurnSlotContext = createContext<{
  slot: HTMLElement | null
  setSlot: (slot: HTMLElement | null) => void
}>({ slot: null, setSlot: () => {} })

/**
 * Lets the study page show whose turn it is in the header, where the source
 * switcher sets out the place.
 */
export function TurnSlotProvider({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  return <TurnSlotContext value={{ slot, setSlot }}>{children}</TurnSlotContext>
}

/**
 * The place for the turn indicator. It has no box of its own, so the
 * indicator lines up with its neighbours.
 */
export function TurnSlot() {
  const { setSlot } = use(TurnSlotContext)
  return <span ref={setSlot} className="contents" />
}

/**
 * Whose turn it is, shown in the header's turn slot: the partner's name, or
 * the learner's first name. Nothing while there is no slot.
 */
export function TurnIndicator({ turn }: { turn: Turn }) {
  const { slot } = use(TurnSlotContext)
  const { data: learner, isError } = useUserInfo(firstName)
  if (slot === null) return null
  // Without a profile the learner is "Me"; while it loads, no name yet.
  const name =
    turn.person === "PARTNER" ? turn.name : (learner ?? (isError ? "Me" : ""))
  return createPortal(
    <p
      role="status"
      aria-live="polite"
      aria-label="Current turn"
      className="h-8 max-w-24 shrink-0 truncate rounded-lg border px-2 text-sm leading-[30px] font-medium text-muted-foreground sm:max-w-40 sm:px-3"
    >
      {name}
    </p>,
    slot
  )
}
