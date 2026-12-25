import { useId, useState } from "react"
import { useImportCards } from "@/cards/api"
import { cardTypeOrder, type CardType } from "@/cards/card-import"
import { ImportCardsDialog } from "@/cards/ImportCardsDialog"
import { AppLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { useSource } from "./api"

/** A JSON source's own page: where its cards come from and how many it has. */
export function JsonSourcePage({ sourceId }: { sourceId: string }) {
  const { data: source } = useSource(sourceId)
  const cardsHeadingId = useId()
  const [importing, setImporting] = useState(false)
  const importCards = useImportCards(sourceId)
  const cardTypes = (source?.cardTypes ?? []).filter((type): type is CardType =>
    cardTypeOrder.includes(type as CardType)
  )

  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle(`JSON / ${sourceId}`)}</title>
      <AppLink
        href="/sources"
        className="self-start rounded-lg text-sm font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Back to sources
      </AppLink>
      <header className="flex flex-wrap items-start justify-between gap-4">
        {/* Until the source is read, and for an unknown one, the identifier names the page. */}
        <h1 className="min-w-0 font-heading text-2xl font-semibold break-words text-strong-foreground">
          {source?.name ?? sourceId}
        </h1>
        <div className="flex items-center gap-3">
          {importCards.isPending && (
            <Spinner aria-label="Importing cards" className="size-5" />
          )}
          <Button
            onClick={() => setImporting(true)}
            disabled={!cardTypes.length || importCards.isPending}
          >
            Import JSON
          </Button>
        </div>
      </header>
      <section aria-labelledby={cardsHeadingId} className="flex flex-col gap-2">
        <h2
          id={cardsHeadingId}
          className="font-heading text-lg font-semibold text-strong-foreground"
        >
          Cards
        </h2>
        {/* Shown once read: an unknown source (null) has no cards. */}
        {source !== undefined && (
          <p>{source?.cardCount ?? 0} cards in this source</p>
        )}
        <p className="text-muted-foreground">
          Cards are added to this source by importing a JSON array matching one
          of its card types. Imported cards are created as drafts.
        </p>
      </section>
      <ImportCardsDialog
        open={importing}
        onOpenChange={setImporting}
        cardTypes={cardTypes}
        onImport={(cardImport) => importCards.mutate(cardImport)}
      />
    </section>
  )
}
