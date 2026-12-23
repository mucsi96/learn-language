import { Add01Icon, Books01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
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
import { fetchApi } from "@/lib/api"
import { useDocumentTitle } from "@/lib/title"

/** The fields of `GET /api/sources` this page reads. */
type Source = {
  id: string
  name: string
  languageLevel: string | null
}

/** Legacy loads the list once, without retrying a failed request. */
function useSources() {
  return useQuery({
    queryKey: ["sources"],
    queryFn: () => fetchApi<Source[]>("/api/sources"),
    retry: false,
  })
}

/**
 * The legacy Sources page: a loader, then the header and either the
 * "Ungrouped" table or the empty state. When the list fails to load, legacy
 * shows the header alone, and so does this page.
 */
export function SourcesPage() {
  useDocumentTitle("Sources")
  const { data: sources, isPending } = useSources()

  if (isPending) {
    return (
      <div className="flex justify-center py-12">
        <Spinner aria-label="Loading sources" className="size-8" />
      </div>
    )
  }

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
            Sources
          </h1>
          <p className="mt-2">Manage your learning sources</p>
        </div>
        {/* Creating a source arrives with its dialog (F11). */}
        <Button disabled>
          <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" />
          Add Source
        </Button>
      </div>
      {sources &&
        (sources.length ? (
          <SourcesTable label="Ungrouped" sources={sources} />
        ) : (
          <Empty className="mt-8">
            <EmptyHeader>
              <EmptyMedia className="text-primary opacity-60">
                <HugeiconsIcon icon={Books01Icon} className="size-20" />
              </EmptyMedia>
              <EmptyTitle className="text-2xl text-strong-foreground">
                No sources yet
              </EmptyTitle>
              <EmptyDescription className="text-base">
                Create your first source to start adding cards.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ))}
    </>
  )
}

function SourcesTable({
  label,
  sources,
}: {
  label: string
  sources: Source[]
}) {
  return (
    <div className="rounded-xl border bg-card">
      <Table aria-label={`${label} sources`}>
        <TableHeader>
          <TableRow>
            <TableHead className="px-4">Name</TableHead>
            <TableHead className="px-4">Level</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sources.map((source) => (
            <TableRow key={source.id}>
              {/* Long names wrap, as in legacy, so the level stays in view on phones. */}
              <TableCell className="min-w-32 px-4 py-3 font-medium whitespace-normal text-strong-foreground">
                {source.name}
              </TableCell>
              <TableCell className="px-4 py-3">
                {source.languageLevel && (
                  <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                    {source.languageLevel}
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
