import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { navigate } from "@/lib/location"
import { reportFailure } from "@/lib/query-client"
import { usePendingPhoto } from "@/photo-grammar/api"
import { CapturePhotoButton } from "@/photo-grammar/CapturePhotoButton"
import { PendingPhotoBanner } from "@/photo-grammar/PendingPhotoBanner"
import { isImageFile, type SourceDetails } from "@/sources/api"
import {
  sourcePagePath,
  useAddPageImage,
  useDeletePageImage,
  type ImagePage,
  type PageImageFile,
} from "./api"
import { CardMakingSteps } from "./CardMakingSteps"
import { CardTypeField } from "./CardTypeField"
import { ImageDropzone } from "./ImageDropzone"
import { PageImage } from "./PageImage"
import { PageViewerFrame } from "./PageViewerFrame"
import { useCardMaking } from "./useCardMaking"

/**
 * A page of an image collection and the way to the pages around it. There is no
 * last page, so the learner can go on to an empty one after the last image and add
 * another there. The image of a page can be deleted, which leaves the page empty.
 * Areas of the images can be selected to create cards from them. For grammar cards,
 * every page also offers to capture a photo of a lesson, and shows the one that waits
 * at the source.
 *
 * `page` is `undefined` while it `isLoading` and when it could not be read.
 */
export function ImagePageViewer({
  sourceId,
  source,
  requestedPage,
  page,
  isLoading,
}: {
  sourceId: string
  source: SourceDetails | null | undefined
  requestedPage: number
  page: ImagePage | undefined
  isLoading: boolean
}) {
  const pageNumber = page?.page ?? requestedPage
  const image = page?.image
  // What became of the picture of `image`. It belongs to one visit of the page: when
  // the page is opened again, it has another `image` and its picture is loaded anew.
  // `page` itself also changes during a visit, when areas on it are remembered.
  const [picture, setPicture] = useState<{
    image: PageImageFile
    outcome: "loaded" | "failed"
  } | null>(null)
  const outcome = picture?.image === image ? picture?.outcome : undefined
  const pageArea = useRef<HTMLDivElement>(null)
  // Kept here, as the learner may turn to a page with an image during an upload.
  const upload = useAddPageImage(sourceId)
  const [rejected, setRejected] = useState(false)
  const deletion = useDeletePageImage(sourceId)
  const cardMaking = useCardMaking(
    sourceId,
    source,
    pageNumber,
    sourcePagePath(sourceId, requestedPage)
  )
  const isForGrammar = !!source?.cardTypes.includes("GRAMMAR")
  const { data: photo } = usePendingPhoto(sourceId, isForGrammar)

  // The keyboard must not start again at the top when the button used is gone.
  const focusPageArea = () => pageArea.current?.focus({ preventScroll: true })

  function add(file: File) {
    // A dropped file has not passed the file input's `accept`, and a file
    // chooser may offer every file in spite of it.
    const isImage = isImageFile(file)
    setRejected(!isImage)
    if (!isImage) {
      // Clears a failed upload, as only the outcome of the last choice counts.
      upload.reset()
      return
    }
    // Given to `mutate`, so it is skipped once the viewer has been left.
    upload.mutate(file, {
      onSuccess: (added) => {
        const path = sourcePagePath(sourceId, added.page)
        // The page open by now, which need not be the one the image was added on.
        if (window.location.pathname !== path) navigate(path)
      },
      // "browse" went away with the upload.
      onSettled: focusPageArea,
    })
  }

  function deleteImage(
    page: number,
    image: PageImageFile,
    button: HTMLElement
  ) {
    deletion.mutate(
      { page, image },
      {
        onSuccess: () => {
          // The learner may have gone on to another control meanwhile.
          const focused = document.activeElement
          if (focused === button || focused === document.body) focusPageArea()
        },
      }
    )
  }

  return (
    <PageViewerFrame
      sourceId={sourceId}
      sourceName={source?.name}
      page={pageNumber}
      pathOfPage={(number) => sourcePagePath(sourceId, number)}
      isLoading={isLoading || (!!image && outcome === undefined)}
      isPageShown={outcome === "loaded"}
      controlsBefore={
        cardMaking.cardTypeChoice && (
          <CardTypeField {...cardMaking.cardTypeChoice} />
        )
      }
      controlsAfter={
        <>
          {page && image && (
            <Button
              variant="outline"
              disabled={deletion.isPending}
              // So that the focus stays.
              focusableWhenDisabled
              className="aria-disabled:opacity-50"
              onClick={(event) =>
                deleteImage(page.page, image, event.currentTarget)
              }
            >
              Delete image
            </Button>
          )}
          {isForGrammar && <CapturePhotoButton sourceId={sourceId} />}
        </>
      }
    >
      {photo && (
        <PendingPhotoBanner
          key={photo.id}
          sourceId={sourceId}
          photo={photo}
          sentences={cardMaking.photoSentences}
          onFocusLost={focusPageArea}
        />
      )}
      {upload.isPending && (
        <Spinner aria-label="Uploading" className="size-6 self-center" />
      )}
      <div
        ref={pageArea}
        tabIndex={-1}
        className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {page && image && outcome !== "failed" && (
          <PageImage
            // So the picture before never stands in for the one being loaded.
            key={image.id}
            page={page.page}
            image={image}
            remembered={page.rememberedAreas}
            selected={cardMaking.selected}
            confirmed={cardMaking.confirmed}
            offersSelecting={cardMaking.offersSelecting}
            onSelect={cardMaking.select}
            onRemove={cardMaking.remove}
            isLoaded={outcome === "loaded"}
            onLoad={() => setPicture({ image, outcome: "loaded" })}
            onError={() => {
              setPicture({ image, outcome: "failed" })
              reportFailure(new Error("The picture could not be shown."))
            }}
          />
        )}
        {page && !image && (
          <ImageDropzone
            isUploading={upload.isPending}
            problem={
              rejected
                ? "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed"
                : upload.isError
                  ? "Upload failed"
                  : null
            }
            onChoose={add}
          />
        )}
      </div>
      <CardMakingSteps steps={cardMaking.steps} />
    </PageViewerFrame>
  )
}
