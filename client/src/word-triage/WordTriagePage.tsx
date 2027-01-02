import type { ReactNode } from "react"
import { AppLink, NavLink } from "@/components/nav-link"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { pageTitle } from "@/lib/title"
import { useSource } from "@/sources/api"
import { type UploadSummary, useUploadWords, useWordQueue } from "./api"
import { TriageDeck } from "./TriageDeck"
import type { ListedWord } from "./word-list"
import { WordListDropzone } from "./WordListDropzone"

/**
 * The Import Words page of a source: its triage, until that is finished, or a place
 * to upload a word list.
 */
export function WordTriagePage({ sourceId }: { sourceId: string }) {
  const source = useSource(sourceId)
  const isWordTriage = source.data?.sourceType === "WORD_TRIAGE"
  // Asked for an unknown source, too: the refusal is reported like any failure.
  const queue = useWordQueue(sourceId, isWordTriage || source.data === null)
  const upload = useUploadWords(sourceId)

  async function uploadWords(words: ListedWord[]) {
    try {
      await upload.mutateAsync(words)
    } catch {
      // The learner has been told, and can choose a file again.
    }
  }

  function loadAgain() {
    void source.refetch()
    // Without the source it is not known yet whether it has a queue.
    if (source.data !== undefined) void queue.refetch()
  }

  function content(): ReactNode {
    if (source.data && !isWordTriage) return <NotAvailable />
    if (queue.data) {
      const { waiting, known, newCards } = queue.data
      if (waiting.length > 0 || known + newCards > 0) {
        return (
          <TriageDeck
            // A queue read again counts the decisions made before, so the deck
            // must forget them at the same moment.
            key={queue.dataUpdatedAt}
            sourceId={sourceId}
            queue={queue.data}
            // The summary of the list before would seem to be about the next one.
            onFinished={upload.reset}
          />
        )
      }
      return (
        <WordListDropzone
          // The summary of the file before would seem to be about this one.
          onChoose={upload.reset}
          onUpload={uploadWords}
        />
      )
    }
    if (source.isLoadingError || queue.isLoadingError) {
      return <LoadingFailed onTryAgain={loadAgain} />
    }
    return (
      <Spinner aria-label="Loading word queue" className="size-6 self-center" />
    )
  }

  return (
    // As wide as the screen on a phone, where it cuts off a flashcard that is
    // dragged to the side instead of making the page wider.
    <section className="-mx-6 flex flex-col gap-6 overflow-x-clip px-6">
      <title>{pageTitle("Word Triage")}</title>
      <AppLink
        href="/sources"
        className="self-start rounded-lg text-sm font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Back to sources
      </AppLink>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Word triage
        </h1>
        {/* Until the source is read, and for an unknown one, the identifier stands in. */}
        <p className="wrap-anywhere text-muted-foreground">
          {source.data?.name ?? sourceId}
        </p>
      </header>
      {/* Always there, as screen readers announce only what changes in it. While
          empty it takes no room. */}
      <p
        role="status"
        className="text-center text-sm text-muted-foreground empty:sr-only"
      >
        {upload.data && summaryText(upload.data.summary)}
      </p>
      {content()}
    </section>
  )
}

const summaryText = (summary: UploadSummary) =>
  [
    `${summary.inFile} words in file`,
    `${summary.toTriage} to triage`,
    `${summary.known} already known`,
    `${summary.withCards} already have cards`,
    `${summary.duplicates} duplicates`,
  ].join(" · ")

function NotAvailable() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Word triage is not available here</EmptyTitle>
        <EmptyDescription>
          Only word triage sources can import a word list.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <NavLink href="/sources" current={false}>
          Back to sources
        </NavLink>
      </EmptyContent>
    </Empty>
  )
}

function LoadingFailed({ onTryAgain }: { onTryAgain: () => void }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Could not load the word queue</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onTryAgain}>Try again</Button>
      </EmptyContent>
    </Empty>
  )
}
