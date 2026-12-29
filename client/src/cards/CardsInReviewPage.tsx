import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { useCardsInReview } from "./api"
import { withForm } from "./card-forms"
import { ReviewCard } from "./ReviewCard"

/**
 * The page of the vocabulary and sentence cards waiting in review, each with
 * its edit form. When they cannot be loaded, only the heading is shown; the
 * failure is reported as a notification.
 */
export function CardsInReviewPage() {
  const { data: cards, isPending } = useCardsInReview()

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Cards In Review")}</title>
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Cards In Review
      </h1>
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
