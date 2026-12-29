import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  RefreshIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { genderColors, genderNames } from "@/study/vocabulary"
import type { Language, PreviewCard } from "./api"

/**
 * The learner's own `cards` to compare voices on, one at a time: the one at
 * `index`, with buttons to move between them in a circle and to load them again.
 */
export function VoicePreview({
  cards,
  isLoading,
  index,
  onMove,
  onLoadAgain,
}: {
  /** `undefined` while they are loading and when loading failed. */
  cards: PreviewCard[] | undefined
  isLoading: boolean
  index: number
  /** Called with the index of the card to show instead. */
  onMove: (index: number) => void
  /** Called to choose the cards again and show the first one. */
  onLoadAgain: () => void
}) {
  const headingId = useId()
  const count = cards?.length ?? 0
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-4"
    >
      <h2
        id={headingId}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        Preview
      </h2>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous card"
          disabled={count === 0}
          onClick={() => onMove((index + count - 1) % count)}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden />
        </Button>
        <p
          aria-live="polite"
          className="min-w-14 text-center text-sm text-muted-foreground tabular-nums"
        >
          {cards && `${count && index + 1} / ${count}`}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next card"
          disabled={count === 0}
          onClick={() => onMove((index + 1) % count)}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} aria-hidden />
        </Button>
        <LoadButton onClick={onLoadAgain} />
      </div>
      <PreviewContent cards={cards} isLoading={isLoading} index={index} />
    </section>
  )
}

function LoadButton({ onClick }: { onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Load new cards"
            className="ml-auto"
            onClick={onClick}
          >
            <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} aria-hidden />
          </Button>
        }
      />
      <TooltipContent>Load new cards</TooltipContent>
    </Tooltip>
  )
}

/** The card at `index`, or what stands in for it. */
function PreviewContent({
  cards,
  isLoading,
  index,
}: {
  cards: PreviewCard[] | undefined
  isLoading: boolean
  index: number
}) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Loading preview"
        className="h-48 animate-pulse rounded-xl bg-muted"
      />
    )
  }
  // The failure is reported as a notification; unread cards are not missing ones.
  if (!cards) return null
  if (!cards.length) {
    return (
      <p className="text-muted-foreground">
        No vocabulary cards with text available for preview
      </p>
    )
  }
  const card = cards[index]
  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground">
      <CardTexts language="de" label="DE">
        <div>
          <CardWord className={card.gender && genderColors[card.gender]}>
            {card.word}
          </CardWord>
          {card.gender && (
            <span lang="en" className="sr-only">
              Gender: {genderNames[card.gender]}
            </span>
          )}
        </div>
        {card.forms.length > 0 && (
          <p className="text-muted-foreground">{card.forms.join(", ")}</p>
        )}
        {card.germanSentence && <p>{card.germanSentence}</p>}
      </CardTexts>
      <CardTexts language="hu" label="HU">
        {card.hungarian && <CardWord>{card.hungarian}</CardWord>}
        {card.hungarianSentence && <p>{card.hungarianSentence}</p>}
      </CardTexts>
    </div>
  )
}

/** The card's texts in one language, under its label. */
function CardTexts({
  language,
  label,
  children,
}: {
  language: Language
  label: string
  children: ReactNode
}) {
  const labelId = useId()
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      lang={language}
      className="flex min-w-0 flex-col gap-2 break-words"
    >
      <p id={labelId} className="text-xs font-medium text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  )
}

function CardWord({
  className,
  children,
}: {
  className?: string | null
  children: string
}) {
  return <h3 className={cn("text-xl font-semibold", className)}>{children}</h3>
}
