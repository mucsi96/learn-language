import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { pageTitle } from "@/lib/title"
import { AddSourceDialog } from "./AddSourceDialog"
import { useSources, type Source } from "./api"

export function SourcesPage() {
  const { data: sources, isPending, isError } = useSources()
  const [adding, setAdding] = useState(false)
  const addSourceButton = (
    <Button onClick={() => setAdding(true)}>Add Source</Button>
  )
  const empty = sources?.length === 0

  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle("Sources")}</title>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
            Sources
          </h1>
          <p className="text-muted-foreground">Manage your learning sources</p>
        </div>
        {/* Without sources the empty state offers the button instead. */}
        {!isPending && !empty && addSourceButton}
      </header>
      <SourceList
        sources={sources}
        isPending={isPending}
        isError={isError}
        addSourceButton={addSourceButton}
      />
      <AddSourceDialog open={adding} onOpenChange={setAdding} />
    </section>
  )
}

function SourceList({
  sources,
  isPending,
  isError,
  addSourceButton,
}: {
  sources: Source[] | undefined
  isPending: boolean
  isError: boolean
  addSourceButton: ReactNode
}) {
  if (isPending) {
    return (
      <Spinner aria-label="Loading sources" className="size-6 self-center" />
    )
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (isError || !sources) {
    return null
  }
  if (!sources.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No sources yet</EmptyTitle>
          <EmptyDescription>
            Create your first source to start adding cards.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{addSourceButton}</EmptyContent>
      </Empty>
    )
  }
  return <SourceTable sources={sources} />
}

function SourceTable({ sources }: { sources: Source[] }) {
  return (
    <Table aria-label="Sources">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead className="w-0">Level</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sources.map((source) => (
          <TableRow key={source.id}>
            <TableCell className="break-words whitespace-normal">
              {source.name}
            </TableCell>
            <TableCell>{source.languageLevel}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
