import { useRef } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { notice } from "@/lib/notice"
import { isImageFile, onlyImageFiles } from "@/sources/api"
import { useCapturePhoto } from "./api"

/**
 * "Capture photo" takes a photo of a grammar lesson with the phone's camera, or
 * has a file chosen where there is none, and uploads it at once to wait at the
 * source. A file of another kind is refused with a notification.
 */
export function CapturePhotoButton({ sourceId }: { sourceId: string }) {
  const input = useRef<HTMLInputElement>(null)
  const { mutate: capture, isPending } = useCapturePhoto(sourceId)

  function choose(file: File) {
    // A file chooser may offer every file in spite of the input's `accept`.
    if (isImageFile(file)) capture(file)
    else toast.error(onlyImageFiles, notice)
  }

  return (
    <>
      <Button
        variant="outline"
        aria-label="Capture photo for grammar cards"
        disabled={isPending}
        // So that the focus stays.
        focusableWhenDisabled
        className="aria-disabled:opacity-50"
        onClick={() => input.current?.click()}
      >
        Capture photo
      </Button>
      <input
        ref={input}
        type="file"
        aria-label="Capture or upload grammar lesson photo"
        accept="image/*"
        // Has phones open the camera at their back instead of a file choice.
        capture="environment"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Else choosing the same file again would be no change.
          event.target.value = ""
          if (file) choose(file)
        }}
      />
    </>
  )
}
