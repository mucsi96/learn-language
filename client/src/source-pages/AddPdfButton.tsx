import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { isPdfFile } from "@/sources/api"
import { useAddPdf } from "./api"

/**
 * "Add PDF" uploads the picked file to the source at once. `onAdded` gets its
 * name when that succeeds, unless the button is gone by then. A file that is
 * not a PDF is rejected instead; `onRejectedChange` hears of every picked file
 * whether it was.
 */
export function AddPdfButton({
  sourceId,
  onAdded,
  onRejectedChange,
}: {
  sourceId: string
  onAdded: (fileName: string) => void
  onRejectedChange: (rejected: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const { mutate: addPdf, isPending } = useAddPdf(sourceId)

  function add(file: File | undefined) {
    if (!file) return
    // A file chooser may offer every file in spite of the input's `accept`.
    const isPdf = isPdfFile(file)
    onRejectedChange(!isPdf)
    // Given to `mutate`, so it is skipped once the viewer has been left.
    if (isPdf) addPdf(file, { onSuccess: () => onAdded(file.name) })
  }

  return (
    <>
      {isPending && <Spinner aria-label="Uploading" className="size-5" />}
      <Button
        variant="outline"
        aria-label="Add PDF document"
        disabled={isPending}
        // So that the focus stays.
        focusableWhenDisabled
        className="aria-disabled:opacity-50"
        onClick={() => input.current?.click()}
      >
        Add PDF
      </Button>
      <input
        ref={input}
        type="file"
        accept=".pdf"
        hidden
        onChange={(event) => {
          add(event.target.files?.[0])
          // Otherwise the browser reports no change when the same file is
          // picked again after a failure.
          event.target.value = ""
        }}
      />
    </>
  )
}
