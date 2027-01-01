import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"
import { useState } from "react"
import { cardsPagePath } from "@/cards/api"
import { cardTypeOrder } from "@/cards/card-import"
import { CompletionDialog } from "@/cards/CompletionDialog"
import { AppLink } from "@/components/nav-link"
import { buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { navigate, useSearch } from "@/lib/location"
import { pageTitle } from "@/lib/title"
import { useSource } from "@/sources/api"
import { AddPdfButton } from "./AddPdfButton"
import { sourcePagePath, useSourcePage } from "./api"
import type { PlacedArea } from "./areas"
import { CardTypeField } from "./CardTypeField"
import { DocumentField } from "./DocumentField"
import { DuplicatesDialog } from "./DuplicatesDialog"
import type { NewFound } from "./found-words"
import { GrammarTopicDialog } from "./GrammarTopicDialog"
import { PageContent } from "./PageContent"
import { isPageCardType } from "./page-card-types"
import { PageField } from "./PageField"
import { useKeptScrollPosition } from "./scroll-position"
import { SelectionBar } from "./SelectionBar"
import { useCardCreation } from "./useCardCreation"
import { useDuplicateReview } from "./useDuplicateReview"
import { useImageRoom } from "./useImageRoom"
import { useSourceWords } from "./useSourceWords"

/**
 * One page of the source's PDF that the address names, or of the one shown last
 * when it names none, and the way to the pages around it, to the source's
 * other PDFs and to adding one. `requestedPage` may be outside the PDF, which
 * shows its first or last page.
 */
export function SourcePageViewer({
  sourceId,
  requestedPage,
}: {
  sourceId: string
  requestedPage: number
}) {
  const requestedPdf = new URLSearchParams(useSearch()).get("pdf")
  const { data: source } = useSource(sourceId)
  const { data, isPending, isPlaceholderData } = useSourcePage(
    sourceId,
    requestedPage,
    requestedPdf
  )
  // While a page loads, the one before only tells how many pages its PDF has.
  const shownPage = isPlaceholderData ? undefined : data
  const pageNumber = shownPage?.page ?? requestedPage
  const shownPdf =
    requestedPdf ?? data?.fileName ?? source?.openingFileName ?? undefined
  const pageCount = data?.fileName === shownPdf ? data?.pageCount : undefined
  const isLastPage = pageCount !== undefined && pageNumber >= pageCount
  const fileNames = source?.fileNames ?? []
  const hasSeveralPdfs = fileNames.length > 1
  // Among several PDFs the links name the one shown, as another window may show
  // another one meanwhile. For a single one the address stays short.
  const linkedPdf = hasSeveralPdfs ? shownPdf : requestedPdf
  const pathOfPage = (page: number) => sourcePagePath(sourceId, page, linkedPdf)
  const openPdf = (fileName: string) =>
    navigate(sourcePagePath(sourceId, 1, fileName))
  const cardTypes = cardTypeOrder.filter((type) =>
    source?.cardTypes.includes(type)
  )
  const offersSelecting =
    source?.sourceType === "PDF" && cardTypes.some(isPageCardType)
  const offersCardTypes = offersSelecting && cardTypes.length > 1
  const {
    selected,
    confirmed,
    newWords,
    cardType,
    isFinding,
    chooseCardType,
    select,
    remove,
    removeWords,
    cancel,
    confirm,
  } = useSourceWords(sourceId, source?.cardTypes)
  const creation = useCardCreation(sourceId)
  // What grammar cards are to be created from once the learner has chosen their topic.
  const [withoutTopic, setWithoutTopic] = useState<{
    words: NewFound[]
    areas: PlacedArea[]
  } | null>(null)
  const review = useDuplicateReview({
    sourceId,
    newWords,
    confirmed,
    onSkip: removeWords,
    onReviewed: (words, areas) => {
      if (words.some(({ type }) => type === "GRAMMAR"))
        setWithoutTopic({ words, areas })
      else creation.create(words, areas, null)
    },
  })
  const room = useImageRoom(
    newWords,
    sourcePagePath(sourceId, requestedPage, requestedPdf)
  )
  const [isFileRejected, setIsFileRejected] = useState(false)
  useKeptScrollPosition(shownPage !== undefined)

  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle(`${pageNumber} / ${sourceId}`)}</title>
      {/* Until the source is read, and for an unknown one, the identifier names the page. */}
      <h1 className="font-heading text-2xl font-semibold break-words text-strong-foreground">
        {source?.name ?? sourceId}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        {offersCardTypes && (
          <CardTypeField
            offered={cardTypes}
            chosen={cardType}
            // The words in these areas were found for cards of this type.
            isLocked={confirmed.length > 0}
            onChoose={chooseCardType}
          />
        )}
        {hasSeveralPdfs && (
          <DocumentField
            fileNames={fileNames}
            shown={shownPdf}
            onChoose={openPdf}
          />
        )}
        <AppLink
          href={pathOfPage(pageNumber - 1)}
          disabled={pageNumber <= 1}
          aria-label="Previous page"
          className={turnClassName}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden />
        </AppLink>
        <PageField
          page={pageNumber}
          pageCount={pageCount}
          onGoTo={(page) => navigate(pathOfPage(page))}
        />
        <AppLink
          href={pathOfPage(pageNumber + 1)}
          disabled={isLastPage}
          aria-label="Next page"
          className={turnClassName}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} aria-hidden />
        </AppLink>
        <div className="ml-auto flex items-center gap-2">
          <AppLink
            href={cardsPagePath(sourceId)}
            aria-label="View all cards"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Cards
          </AppLink>
          <AddPdfButton
            sourceId={sourceId}
            onAdded={openPdf}
            onRejectedChange={setIsFileRejected}
          />
        </div>
      </div>
      {isFileRejected && (
        <p role="alert" className="text-right text-sm text-destructive-soft">
          Only PDF files are allowed
        </p>
      )}
      {(isPending || isPlaceholderData) && (
        <Spinner aria-label="Loading page" className="size-6 self-center" />
      )}
      {shownPage && (
        <PageContent
          // A drag belongs to one page of one PDF.
          key={`${shownPage.page} ${shownPage.fileName}`}
          page={shownPage}
          selected={selected}
          confirmed={confirmed}
          offersSelecting={offersSelecting}
          onSelect={select}
          onRemove={remove}
          onRemoveWord={(cardId) => removeWords([cardId])}
        />
      )}
      {/* For the areas of all pages, so also while none is shown. */}
      <SelectionBar
        selectedCount={selected.length}
        canConfirm={cardType !== null}
        needsCardType={offersCardTypes && cardType === null}
        newWordCount={creation.isCreating ? 0 : newWords.length}
        room={room}
        isFinding={isFinding}
        isChecking={review.isChecking}
        onCancel={cancel}
        onConfirm={confirm}
        onCreate={review.check}
      />
      {review.duplicates && (
        <DuplicatesDialog
          duplicates={review.duplicates}
          onContinue={review.resume}
          onCancel={review.cancel}
        />
      )}
      {withoutTopic && (
        <GrammarTopicDialog
          onContinue={(topic) => {
            setWithoutTopic(null)
            creation.create(withoutTopic.words, withoutTopic.areas, topic)
          }}
          onCancel={() => setWithoutTopic(null)}
        />
      )}
      {creation.progress && (
        <CompletionDialog
          progress={creation.progress}
          isBusy={creation.isRemembering}
          onClose={creation.close}
        />
      )}
    </section>
  )
}

// `cn` lets the outline's border win over the base's transparent one.
const turnClassName = cn(
  buttonVariants({ variant: "outline", size: "icon-lg" }),
  "rounded-lg aria-disabled:pointer-events-none aria-disabled:opacity-50"
)
