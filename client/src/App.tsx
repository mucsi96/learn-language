import type { ReactNode } from "react"
import { CardsPage } from "@/cards/CardsPage"
import { AppLink, NavLink } from "@/components/nav-link"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { usePathname } from "@/lib/location"
import { pageTitle } from "@/lib/title"
import { ProfileMenu } from "@/profile/ProfileMenu"
import { JsonSourcePage } from "@/sources/JsonSourcePage"
import { SourcesPage } from "@/sources/SourcesPage"
import { StudyPage } from "@/study/StudyPage"
import { useUsageTelemetry } from "@/usage/telemetry"

export function App() {
  const pathname = usePathname()
  useUsageTelemetry()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 border-b px-4 py-4 sm:px-6">
        <AppLink
          href="/"
          className="rounded-lg font-heading text-lg font-semibold text-strong-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Learn language
        </AppLink>
        <ProfileMenu />
      </header>
      <main className="mx-auto w-full max-w-7xl p-6">{page(pathname)}</main>
    </div>
  )
}

function page(pathname: string): ReactNode {
  if (pathname === "/") {
    return <HomePage />
  }
  if (pathname === "/sources") {
    return <SourcesPage />
  }
  const jsonPageOf = sourceIdIn(pathname, "json")
  if (jsonPageOf !== null) {
    return <JsonSourcePage key={jsonPageOf} sourceId={jsonPageOf} />
  }
  const cardsPageOf = sourceIdIn(pathname, "cards")
  if (cardsPageOf !== null) {
    return <CardsPage key={cardsPageOf} sourceId={cardsPageOf} />
  }
  const studyPageOf = sourceIdIn(pathname, "study")
  if (studyPageOf !== null) {
    return <StudyPage key={studyPageOf} sourceId={studyPageOf} />
  }
  return <NotFound />
}

/**
 * The identifier of the source whose page `/sources/<id>/<page>` the path is,
 * or `null` when it is not that page or the identifier is not validly encoded.
 * The identifier may be empty, so the segment may be too.
 */
function sourceIdIn(pathname: string, page: string): string | null {
  const match = new RegExp(`^/sources/([^/]*)/${page}$`).exec(pathname)
  if (!match) {
    return null
  }
  try {
    return decodeURIComponent(match[1])
  } catch {
    return null
  }
}

function HomePage() {
  return (
    <section className="flex flex-col gap-2">
      <title>{pageTitle()}</title>
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Learn Language
      </h1>
      <p className="text-muted-foreground">
        Learn German with spaced-repetition flashcards created from learning
        sources such as PDF textbooks.
      </p>
    </section>
  )
}

function NotFound() {
  return (
    <Empty>
      <title>{pageTitle("Page not found")}</title>
      <EmptyHeader>
        <EmptyTitle>Page not found</EmptyTitle>
        <EmptyDescription>There is no page at this address.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <NavLink href="/" current={false}>
          Go to the home page
        </NavLink>
      </EmptyContent>
    </Empty>
  )
}
