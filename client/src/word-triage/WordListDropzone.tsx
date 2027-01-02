import { useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { type ListedWord, readWordList } from "./word-list"

/**
 * Where the learner adds a word list, by dropping its file or picking it. Of
 * several files dropped together the first counts. A file that is no word list is
 * explained here; the words of any other go to `onUpload` at once. Until it
 * settles no other file is taken.
 */
export function WordListDropzone({
  onChoose,
  onUpload,
}: {
  /** Called with every file that is taken, before it is checked. */
  onChoose: () => void
  /** Settles when the upload has ended, also when it failed. */
  onUpload: (words: ListedWord[]) => Promise<void>
}) {
  const headingId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [chosen, setChosen] = useState<{
    fileName: string
    /** Why it is no word list, as far as it is known. */
    problems: string[]
  } | null>(null)
  // From choosing a file until it is checked and its words are uploaded.
  const [isStaging, setIsStaging] = useState(false)

  async function choose(files: FileList | null) {
    const file = files?.[0]
    if (!file || isStaging) return
    onChoose()
    setIsStaging(true)
    setChosen({ fileName: file.name, problems: [] })
    const check = await readWordList(file)
    if (check.kind === "valid") {
      await onUpload(check.words)
    } else {
      setChosen({ fileName: file.name, problems: check.problems })
    }
    setIsStaging(false)
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-4 text-center sm:p-8"
      // Without this the browser refuses the drop.
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        // Otherwise the browser leaves the app to open the file.
        event.preventDefault()
        void choose(event.dataTransfer.files)
      }}
    >
      <h2
        id={headingId}
        className="font-heading text-lg font-medium text-strong-foreground"
      >
        Drop a word list
      </h2>
      <p className="max-w-prose text-sm text-balance text-muted-foreground">
        Drag the analyzer JSON here, or pick it from your device. Words you
        already know and words that already have a card are filtered out
        automatically.
      </p>
      <Button
        disabled={isStaging}
        // So that the focus stays.
        focusableWhenDisabled
        className="aria-disabled:opacity-50"
        onClick={() => input.current?.click()}
      >
        Choose JSON file
      </Button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          void choose(event.target.files)
          // Otherwise the browser reports no change when the same file is
          // picked again.
          event.target.value = ""
        }}
      />
      {chosen && (
        <p className="text-sm font-medium wrap-anywhere">{chosen.fileName}</p>
      )}
      {isStaging && <Spinner aria-label="Staging words" className="size-6" />}
      {chosen && chosen.problems.length > 0 && (
        <div
          role="alert"
          className="flex flex-col gap-1 text-sm wrap-anywhere text-destructive-soft"
        >
          {chosen.problems.map((problem) => (
            <p key={problem}>{problem}</p>
          ))}
        </div>
      )}
    </section>
  )
}
