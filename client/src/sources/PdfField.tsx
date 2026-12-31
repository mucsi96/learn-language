import { useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError } from "@/components/ui/field"
import { isPdfFile } from "./api"

/**
 * The choice of the PDF a source gets; `null` while none is chosen. A PDF can
 * be dropped on the field at any time, also in place of the chosen one.
 */
export function PdfField({
  file,
  onFileChange,
}: {
  file: File | null
  onFileChange: (file: File | null) => void
}) {
  const [rejected, setRejected] = useState(false)

  // A dropped file has not passed the file input's `accept`, and a file
  // chooser may offer every file in spite of it.
  function choose(files: FileList | null) {
    const chosen = files?.[0]
    if (!chosen) {
      return
    }
    const isPdf = isPdfFile(chosen)
    setRejected(!isPdf)
    if (isPdf) {
      onFileChange(chosen)
    }
  }

  return (
    <Field
      aria-label="PDF"
      className="rounded-lg border border-dashed p-4"
      // Without this the browser refuses the drop.
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        // Otherwise the browser leaves the app to open the file.
        event.preventDefault()
        choose(event.dataTransfer.files)
      }}
    >
      {file === null ? (
        <EmptyPdf onChoose={choose} />
      ) : (
        <ChosenPdf file={file} onRemove={() => onFileChange(null)} />
      )}
      {rejected && (
        <FieldError className="text-center text-destructive-soft">
          Only PDF files are allowed
        </FieldError>
      )}
    </Field>
  )
}

function EmptyPdf({
  onChoose,
}: {
  onChoose: (files: FileList | null) => void
}) {
  const hintId = useId()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-center text-sm">
        Drag and drop a PDF file here or{" "}
        <Button
          variant="outline"
          size="sm"
          aria-describedby={hintId}
          onClick={() => input.current?.click()}
        >
          browse
        </Button>
      </p>
      <FieldDescription id={hintId}>PDF files only</FieldDescription>
      <input
        ref={input}
        type="file"
        accept=".pdf"
        hidden
        onChange={(event) => onChoose(event.target.files)}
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
