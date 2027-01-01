import { useId, useRef } from "react"
import { Button } from "@/components/ui/button"

/**
 * Where the learner adds an image, by dropping it or picking it with "browse". Of
 * several files dropped together the first counts. While one `isUploading` no
 * other is taken. `problem` says why the last one could not be added.
 */
export function ImageDropzone({
  isUploading,
  problem,
  onChoose,
}: {
  isUploading: boolean
  problem: string | null
  onChoose: (file: File) => void
}) {
  const hintId = useId()
  const input = useRef<HTMLInputElement>(null)

  function choose(files: FileList | null) {
    const chosen = files?.[0]
    if (chosen && !isUploading) onChoose(chosen)
  }

  return (
    <section
      aria-label="Image upload dropzone"
      className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-4"
      // Without this the browser refuses the drop.
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        // Otherwise the browser leaves the app to open the file.
        event.preventDefault()
        choose(event.dataTransfer.files)
      }}
    >
      {!isUploading && (
        <>
          <p className="text-center text-sm">
            Drag and drop an image here or{" "}
            <Button
              variant="outline"
              size="sm"
              aria-describedby={hintId}
              onClick={() => input.current?.click()}
            >
              browse
            </Button>
          </p>
          <input
            ref={input}
            type="file"
            accept=".png,.jpg,.jpeg,.gif,.webp"
            hidden
            onChange={(event) => {
              choose(event.target.files)
              // Otherwise the browser reports no change when the same file is
              // picked again.
              event.target.value = ""
            }}
          />
        </>
      )}
      <p id={hintId} className="text-sm text-muted-foreground">
        PNG, JPG, JPEG, GIF, WEBP
      </p>
      {problem && (
        <p role="alert" className="text-center text-sm text-destructive-soft">
          {problem}
        </p>
      )}
    </section>
  )
}
