import { useSearch } from "@/lib/location"
import { useSource } from "@/sources/api"
import { sourcePagePath, useSourcePage } from "./api"
import { ImagePageViewer } from "./ImagePageViewer"
import { PageViewerFrame } from "./PageViewerFrame"
import { PdfPageViewer } from "./PdfPageViewer"

/**
 * The page of the source that the address names, in the viewer for the source's
 * type. `requestedPage` may be one the source does not have, which shows its first
 * or last page. Among several PDFs the address may also name one.
 */
export function SourcePageViewer({
  sourceId,
  requestedPage,
}: {
  sourceId: string
  requestedPage: number
}) {
  const requestedPdf = new URLSearchParams(useSearch()).get("pdf")
  const { data: source, isPending: isSourcePending } = useSource(sourceId)
  const { data, isPending, isPlaceholderData } = useSourcePage(
    sourceId,
    requestedPage,
    requestedPdf
  )
  const isLoading = isPending || isPlaceholderData
  // The page tells the type the source has now, the cached source maybe an earlier one.
  const sourceType = data?.sourceType ?? source?.sourceType

  if (sourceType === undefined && (isPending || isSourcePending)) {
    // Without the controls that only one type has, as they might not stay.
    return (
      <PageViewerFrame
        sourceId={sourceId}
        sourceName={undefined}
        page={requestedPage}
        pathOfPage={(page) => sourcePagePath(sourceId, page, requestedPdf)}
        isLoading
        isPageShown={false}
      />
    )
  }
  if (sourceType === "IMAGES") {
    return (
      <ImagePageViewer
        sourceId={sourceId}
        sourceName={source?.name}
        requestedPage={requestedPage}
        page={data?.sourceType === "IMAGES" && !isLoading ? data : undefined}
        isLoading={isLoading}
      />
    )
  }
  return (
    <PdfPageViewer
      sourceId={sourceId}
      source={source}
      requestedPage={requestedPage}
      requestedPdf={requestedPdf}
      data={data?.sourceType === "PDF" ? data : undefined}
      isLoading={isLoading}
    />
  )
}
