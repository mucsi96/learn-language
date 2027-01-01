import { useState } from "react"
import { cardTypeOrder } from "@/cards/card-import"
import { CompletionDialog } from "@/cards/CompletionDialog"
import { navigate } from "@/lib/location"
import type { SourceDetails } from "@/sources/api"
import { AddPdfButton } from "./AddPdfButton"
import { sourcePagePath, type PdfPage } from "./api"
import type { PlacedArea } from "./areas"
import { CardTypeField } from "./CardTypeField"
import { DocumentField } from "./DocumentField"
import { DuplicatesDialog } from "./DuplicatesDialog"
import type { NewFound } from "./found-words"
import { GrammarTopicDialog } from "./GrammarTopicDialog"
import { PageContent } from "./PageContent"
import { isPageCardType } from "./page-card-types"
import { PageViewerFrame } from "./PageViewerFrame"
import { SelectionBar } from "./SelectionBar"
import { useCardCreation } from "./useCardCreation"
import { useDuplicateReview } from "./useDuplicateReview"
import { useImageRoom } from "./useImageRoom"
import { useSourceWords } from "./useSourceWords"

/**
 * A page of one of the source's PDFs, and the way to the pages around it, to the
 * source's other PDFs and to adding one. Areas of the pages can be selected to
 * create cards from them.
 *
 * `requestedPdf` is `null` for the PDF shown last. `requestedPage` may be outside
 * the PDF, which shows its first or last page. `data` is that page or, while it
 * `isLoading`, the one before, if any.
 */
export function PdfPageViewer({
  sourceId,
  source,
  requestedPage,
  requestedPdf,
  data,
  isLoading,
}: {
  sourceId: string
  source: SourceDetails | null | undefined
  requestedPage: number
  requestedPdf: string | null
  data: PdfPage | undefined
  isLoading: boolean
}) {
  // While a page loads, the one before only tells how many pages its PDF has.
  const shownPage = isLoading ? undefined : data
  const pageNumber = shownPage?.page ?? requestedPage
  const shownPdf =
    requestedPdf ?? data?.fileName ?? source?.openingFileName ?? undefined
  const pageCount = data?.fileName === shownPdf ? data?.pageCount : undefined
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

  return (
    <PageViewerFrame
      sourceId={sourceId}
      sourceName={source?.name}
      page={pageNumber}
      pageCount={pageCount}
      pathOfPage={pathOfPage}
      controlsBefore={
        <>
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
        </>
      }
      controlsAfter={
        <AddPdfButton
          sourceId={sourceId}
          onAdded={openPdf}
          onRejectedChange={setIsFileRejected}
        />
      }
      isLoading={isLoading}
      isPageShown={shownPage !== undefined}
    >
      {isFileRejected && (
        <p role="alert" className="text-right text-sm text-destructive-soft">
          Only PDF files are allowed
        </p>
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
    </PageViewerFrame>
  )
}
