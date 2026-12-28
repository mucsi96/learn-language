import { Delete02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId, useState, type FormEvent, type ReactNode } from "react"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { pageTitle } from "@/lib/title"
import {
  useClearKnownWords,
  useDeleteKnownWord,
  useImportKnownWords,
  useKnownWords,
  type KnownWord,
} from "./api"

/** The settings page that imports and lists the words the learner already knows. */
export function KnownWordsPage() {
  // Held here for both parts: clearing the list also removes the import's message.
  const importWords = useImportKnownWords()

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <title>{pageTitle("Known Words")}</title>
      <h1 className="sr-only">Known Words</h1>
      <ImportForm importWords={importWords} />
      <KnownWordList importWords={importWords} />
    </div>
  )
}

function PartHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-heading text-2xl font-semibold text-strong-foreground">
      {children}
    </h2>
  )
}

/** The field for pasted words; "Import" adds them and says how many are new. */
function ImportForm({
  importWords,
}: {
  importWords: ReturnType<typeof useImportKnownWords>
}) {
  const id = useId()
  const [text, setText] = useState("")
  const canImport = text.trim() !== "" && !importWords.isPending

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // A failure keeps the text, so the learner can correct it or try again.
    importWords.mutate(text, { onSuccess: () => setText("") })
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <PartHeading>Import Known Words</PartHeading>
      <p className="text-muted-foreground">
        Paste CSV data with German words and Hungarian translations. Each line
        should have format: german word, hungarian translation
      </p>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <Label htmlFor={id}>Words to import (CSV)</Label>
        {/* Read-only during an import, whose success empties the field. */}
        <Textarea
          id={id}
          aria-label="Words to import"
          value={text}
          placeholder={"Haus, ház\nBaum, fa\nWasser, víz"}
          readOnly={importWords.isPending}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setText(event.target.value)}
          className="max-h-80 min-h-40"
        />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" aria-label="Import words" disabled={!canImport}>
            Import
          </Button>
          <p role="status" className="text-sm text-muted-foreground">
            {importWords.data &&
              `${importWords.data.imported} new words imported`}
          </p>
        </div>
      </form>
    </section>
  )
}

/** The known words and, once they are read, how many there are and a way to clear them. */
function KnownWordList({
  importWords,
}: {
  importWords: ReturnType<typeof useImportKnownWords>
}) {
  const { data: words, isPending } = useKnownWords()
  const [confirming, setConfirming] = useState(false)
  // Held here, not in the table, which goes away with the last word.
  const deleteWord = useDeleteKnownWord()
  const clearWords = useClearKnownWords()

  function clear() {
    importWords.reset()
    clearWords.mutate()
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PartHeading>
          {words ? `Known Words (${words.length})` : "Known Words"}
        </PartHeading>
        {words && words.length > 0 && (
          // Clearing resets the import, which would lose the result of a running one.
          <Button
            variant="destructive"
            size="sm"
            disabled={importWords.isPending}
            onClick={() => setConfirming(true)}
          >
            Clear all known words
          </Button>
        )}
      </div>
      {isPending && <LoadingWords />}
      {/* A failure is reported as a notification; an unread list is not an empty one. */}
      {words &&
        (words.length > 0 ? (
          <WordTable words={words} onDelete={deleteWord.mutate} />
        ) : (
          <NoWords />
        ))}
      <ConfirmationDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={clear}
      >
        Delete all {words?.length} known words?
      </ConfirmationDialog>
    </section>
  )
}

function NoWords() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>No known words yet</EmptyTitle>
        <EmptyDescription>
          Import words from other applications to skip them during card creation
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** All words; a long list scrolls by itself instead of making the page longer. */
function WordTable({
  words,
  onDelete,
}: {
  words: KnownWord[]
  onDelete: (id: number) => void
}) {
  return (
    <div className="max-h-[70svh] overflow-y-auto">
      <Table aria-label="Known words" className="table-fixed">
        <WordColumns />
        <TableBody>
          {words.map(({ id, word, hungarianTranslation }) => (
            <TableRow key={id}>
              <TableCell className="break-words whitespace-normal">
                {word}
              </TableCell>
              <TableCell className="break-words whitespace-normal">
                {hungarianTranslation ?? "-"}
              </TableCell>
              <TableCell className="py-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete word"
                  onClick={() => onDelete(id)}
                >
                  <HugeiconsIcon
                    icon={Delete02Icon}
                    strokeWidth={2}
                    aria-hidden
                  />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function LoadingWords() {
  return (
    <Table
      aria-label="Loading known words"
      aria-busy="true"
      className="table-fixed"
    >
      <WordColumns />
      <TableBody>
        {Array.from({ length: 10 }, (_, row) => (
          <TableRow key={row}>
            <TableCell>
              <div className="h-5 animate-pulse rounded-lg bg-muted" />
            </TableCell>
            <TableCell>
              <div className="h-5 animate-pulse rounded-lg bg-muted" />
            </TableCell>
            <TableCell />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function WordColumns() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>German</TableHead>
        <TableHead>Hungarian</TableHead>
        {/* As wide as the button and the cell's padding. */}
        <TableHead className="w-15">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  )
}
