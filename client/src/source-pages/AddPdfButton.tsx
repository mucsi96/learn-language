import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAddPdf } from "./api"

/**
 * "Add PDF" uploads the picked file to the source at once. `onAdded` gets its
 * name when that succeeds, unless the button is gone by then.
 */
export function AddPdfButton({
  sourceId,
  onAdded,
}: {
  sourceId: string
  onAdded: (fileName: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const { mutate: addPdf, isPending } = useAddPdf(sourceId)

  function add(files: FileList | null) {
    const pdf = files?.[0]
    // Given to `mutate`, so it is skipped once the viewer has been left.
    if (pdf) addPdf(pdf, { onSuccess: () => onAdded(pdf.name) })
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
        onChange={(event) => add(event.target.files)}
      />
    </>
  )
}
