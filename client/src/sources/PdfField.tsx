import { useId, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription } from "@/components/ui/field"

/** The choice of the PDF a source gets; `null` while none is chosen. */
export function PdfField({
  file,
  onFileChange,
}: {
  file: File | null
  onFileChange: (file: File | null) => void
}) {
  return (
    <Field className="rounded-lg border border-dashed p-4">
      {file === null ? (
        <EmptyPdf onChoose={onFileChange} />
      ) : (
        <ChosenPdf file={file} onRemove={() => onFileChange(null)} />
      )}
    </Field>
  )
}

function EmptyPdf({ onChoose }: { onChoose: (file: File) => void }) {
  const hintId = useId()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        variant="outline"
        aria-describedby={hintId}
        onClick={() => input.current?.click()}
      >
        browse
      </Button>
      <FieldDescription id={hintId}>PDF files only</FieldDescription>
      <input
        ref={input}
        type="file"
        accept=".pdf"
        hidden
        onChange={(event) => {
          const chosen = event.target.files?.[0]
          if (chosen) {
            onChoose(chosen)
          }
        }}
      />
    </div>
  )
}

function ChosenPdf({ file, onRemove }: { file: File; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-4">
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium wrap-anywhere">{file.name}</p>
        <p className="text-muted-foreground">{sizeInMegabytes(file.size)}</p>
      </div>
      <Button variant="outline" onClick={onRemove}>
        Remove file
      </Button>
    </div>
  )
}

function sizeInMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
