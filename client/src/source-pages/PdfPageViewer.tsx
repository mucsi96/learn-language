import { useState } from "react"
import { navigate } from "@/lib/location"
import type { SourceDetails } from "@/sources/api"
import { AddPdfButton } from "./AddPdfButton"
import { sourcePagePath, type PdfPage } from "./api"
import { CardMakingSteps } from "./CardMakingSteps"
import { CardTypeField } from "./CardTypeField"
import { DocumentField } from "./DocumentField"
import { PageContent } from "./PageContent"
import { PageViewerFrame } from "./PageViewerFrame"
import { useCardMaking } from "./useCardMaking"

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
  const cardMaking = useCardMaking(
    sourceId,
    source,
    pageNumber,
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
          {cardMaking.cardTypeChoice && (
            <CardTypeField {...cardMaking.cardTypeChoice} />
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
          selected={cardMaking.selected}
          confirmed={cardMaking.confirmed}
          offersSelecting={cardMaking.offersSelecting}
          onSelect={cardMaking.select}
          onRemove={cardMaking.remove}
          onRemoveWord={(cardId) => cardMaking.removeWords([cardId])}
        />
      )}
      <CardMakingSteps steps={cardMaking.steps} />
    </PageViewerFrame>
  )
}
