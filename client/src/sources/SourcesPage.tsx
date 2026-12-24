import {
  Empty,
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
import { useSources, type Source } from "./api"

export function SourcesPage() {
  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle("Sources")}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Sources
        </h1>
        <p className="text-muted-foreground">Manage your learning sources</p>
      </header>
      <SourceList />
    </section>
  )
}

function SourceList() {
  const { data: sources, isPending, isError } = useSources()

  if (isPending) {
    return (
      <Spinner aria-label="Loading sources" className="size-6 self-center" />
    )
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (isError) {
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
