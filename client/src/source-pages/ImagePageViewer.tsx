import { useState } from "react"
import { reportFailure } from "@/lib/query-client"
import { sourcePagePath, type ImagePage } from "./api"
import { PageImage } from "./PageImage"
import { PageViewerFrame } from "./PageViewerFrame"

/**
 * A page of an image collection and the way to the pages around it. There is no
 * last page, so the learner can go on to an empty one after the last image.
 * `page` is `undefined` while it `isLoading` and when it could not be read.
 */
export function ImagePageViewer({
  sourceId,
  sourceName,
  requestedPage,
  page,
  isLoading,
}: {
  sourceId: string
  sourceName: string | undefined
  requestedPage: number
  page: ImagePage | undefined
  isLoading: boolean
}) {
  // What became of the picture of `page`. It belongs to one visit of the page: when
  // the page is opened again, its picture is loaded anew.
  const [picture, setPicture] = useState<{
    page: ImagePage
    outcome: "loaded" | "failed"
  } | null>(null)
  const outcome = picture?.page === page ? picture?.outcome : undefined
  const image = page?.image

  return (
    <PageViewerFrame
      sourceId={sourceId}
      sourceName={sourceName}
      page={page?.page ?? requestedPage}
      pathOfPage={(number) => sourcePagePath(sourceId, number)}
      isLoading={isLoading || (!!image && outcome === undefined)}
      isPageShown={outcome === "loaded"}
    >
      {page && image && outcome !== "failed" && (
        <PageImage
          // So the picture before never stands in for the one being loaded.
          key={image.id}
          image={image}
          isLoaded={outcome === "loaded"}
          onLoad={() => setPicture({ page, outcome: "loaded" })}
          onError={() => {
            setPicture({ page, outcome: "failed" })
            reportFailure(new Error("The picture could not be shown."))
          }}
        />
      )}
    </PageViewerFrame>
  )
}
