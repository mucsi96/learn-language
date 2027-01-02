import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"
import type { ReactNode } from "react"
import { cardsPagePath } from "@/cards/api"
import { AppLink } from "@/components/nav-link"
import { buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { navigate } from "@/lib/location"
import { pageTitle } from "@/lib/title"
import { PageField } from "./PageField"
import { useKeptScrollPosition } from "./scroll-position"

/**
 * What the page viewers of all sources share: the source's name, the way to the
 * pages around `page` and to the source's cards, and the indicator while the page
 * `isLoading`. The page itself, with all that belongs to it, is the `children`;
 * `isPageShown` tells when it can be seen. `controlsBefore` and `controlsAfter`
 * stand around the shared controls.
 */
export function PageViewerFrame({
  sourceId,
  sourceName,
  page,
  pageCount,
  pathOfPage,
  controlsBefore,
  controlsAfter,
  isLoading,
  isPageShown,
  children,
}: {
  sourceId: string
  /** Until the source is read, and for an unknown one, its identifier stands in. */
  sourceName: string | undefined
  page: number
  /** `undefined` while it is unknown, and for a source without a last page. */
  pageCount?: number
  pathOfPage: (page: number) => string
  controlsBefore?: ReactNode
  controlsAfter?: ReactNode
  isLoading: boolean
  isPageShown: boolean
  children?: ReactNode
}) {
  const isLastPage = pageCount !== undefined && page >= pageCount
  useKeptScrollPosition(isPageShown)

  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle(`${page} / ${sourceId}`)}</title>
      <h1 className="font-heading text-2xl font-semibold break-words text-strong-foreground">
        {sourceName ?? sourceId}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        {controlsBefore}
        <AppLink
          href={pathOfPage(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className={turnClassName}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden />
        </AppLink>
        <PageField
          page={page}
          pageCount={pageCount}
          onGoTo={(target) => navigate(pathOfPage(target))}
        />
        <AppLink
          href={pathOfPage(page + 1)}
          disabled={isLastPage}
          aria-label="Next page"
          className={turnClassName}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} aria-hidden />
        </AppLink>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <AppLink
            href={cardsPagePath(sourceId)}
            aria-label="View all cards"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Cards
          </AppLink>
          {controlsAfter}
        </div>
      </div>
      {isLoading && (
        <Spinner aria-label="Loading page" className="size-6 self-center" />
      )}
      {children}
    </section>
  )
}

// `cn` lets the outline's border win over the base's transparent one.
const turnClassName = cn(
  buttonVariants({ variant: "outline", size: "icon-lg" }),
  "rounded-lg aria-disabled:pointer-events-none aria-disabled:opacity-50"
)
