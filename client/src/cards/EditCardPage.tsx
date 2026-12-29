import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { useCard } from "./api"
import { withForm } from "./card-forms"
import { CardEditor } from "./CardEditor"

/**
 * A card's own page: a heading naming the card's kind, then its fields. A card
 * that cannot be loaded leaves nothing but the title; the failure is reported
 * as a notification.
 */
export function EditCardPage({
  sourceId,
  cardId,
}: {
  sourceId: string
  cardId: string
}) {
  const { data: card, isPending } = useCard(sourceId, cardId)

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Edit Card")}</title>
      {isPending ? (
        <Spinner aria-label="Loading card" className="size-6 self-center" />
      ) : (
        card &&
        withForm(card, (draft, form) => (
          <CardEditor key={card.id} card={draft} form={form} />
        ))
      )}
    </section>
  )
}
