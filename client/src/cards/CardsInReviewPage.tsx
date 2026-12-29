import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { useCardsInReview } from "./api"
import { withForm } from "./card-forms"
import { ReviewCard } from "./ReviewCard"

/**
 * The page of the cards of every kind waiting in review, each with its edit
 * form, and the number of those left to review, which stays at the top of the
 * screen, on wider screens with the heading. When they cannot be loaded, only
 * the heading is shown; the failure is reported as a notification.
 */
export function CardsInReviewPage() {
  const { data: cards, isPending } = useCardsInReview()
  const remaining =
    cards?.filter((card) => card.readiness === "IN_REVIEW").length ?? 0

  return (
    // What takes the focus keeps clear of the row at the top: its height, 3.5rem,
    // and some space for the focus ring.
    <section className="flex min-w-0 flex-col gap-6 [&_:is(a,button,input,textarea,[tabindex])]:scroll-mt-[calc(env(safe-area-inset-top)+4rem)]">
      <title>{pageTitle("Cards In Review")}</title>
      {/* One row that stays at the top. On a phone, where not all of it fits one
          line, the heading scrolls away and only the row below it stays. */}
      <div className="contents sm:sticky sm:top-[env(safe-area-inset-top)] sm:z-10 sm:-my-3 sm:flex sm:h-14 sm:items-center sm:justify-between sm:gap-3 sm:bg-background">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Cards In Review
        </h1>
        {/* As high with the counter as without it, so nothing jumps. */}
        <div className="sticky top-[env(safe-area-inset-top)] z-10 -my-3 flex h-14 items-center justify-end bg-background sm:static sm:my-0">
          {remaining > 0 && <RemainingCards count={remaining} />}
        </div>
      </div>
      {isPending && (
        <Spinner
          aria-label="Loading cards in review"
          className="size-6 self-center"
        />
      )}
      {cards?.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No cards in review</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
      {cards?.map((card) =>
        withForm(card, (draft, form) => (
          <ReviewCard key={card.id} card={draft} form={form} />
        ))
      )}
    </section>
  )
}

function RemainingCards({ count }: { count: number }) {
  const name = `Remaining cards: ${count}`
  return (
    <p
      role="status"
      aria-label={name}
      title={name}
      className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg border px-2 text-sm font-medium text-muted-foreground tabular-nums"
    >
      {count}
    </p>
  )
}
