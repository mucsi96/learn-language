import { useState, type ReactNode } from "react"
import { cardsPagePath } from "@/cards/api"
import { CardsInReviewPage } from "@/cards/CardsInReviewPage"
import { CardsPage } from "@/cards/CardsPage"
import { EditCardPage } from "@/cards/EditCardPage"
import { AppLink, NavLink } from "@/components/nav-link"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { HomePage } from "@/home/HomePage"
import { usePathname, useSearch } from "@/lib/location"
import { pageTitle } from "@/lib/title"
import { cn } from "@/lib/utils"
import { ModelUsagePage } from "@/model-usage/ModelUsagePage"
import { startingFilters, type UsageFilters } from "@/model-usage/usage-filters"
import { ProfileMenu } from "@/profile/ProfileMenu"
import { BillingAlerts } from "@/provider-billing/BillingAlerts"
import { isSettingsPath, SettingsPage } from "@/settings/SettingsPage"
import { SourceWordsProvider } from "@/source-pages/source-words"
import { SourcePageViewer } from "@/source-pages/SourcePageViewer"
import { JsonSourcePage } from "@/sources/JsonSourcePage"
import { ownPagePath } from "@/sources/own-page"
import { SourceListSwitcher } from "@/sources/SourceListSwitcher"
import { SourcesPage } from "@/sources/SourcesPage"
import { StoriesPage } from "@/stories/StoriesPage"
import { StoryPage } from "@/stories/StoryPage"
import { usePomodoro } from "@/study/pomodoro"
import { PomodoroAlert } from "@/study/PomodoroAlert"
import { PomodoroEntries } from "@/study/PomodoroEntries"
import { SourceSwitcher } from "@/study/SourceSwitcher"
import { StudyPage } from "@/study/StudyPage"
import { StudyPomodoro } from "@/study/StudyPomodoro"
import { TurnSlotProvider } from "@/study/turn"
import { useUsageTelemetry } from "@/usage/telemetry"
import { WordTriagePage } from "@/word-triage/WordTriagePage"

/**
 * The header above the current page, clear of the areas the device keeps for
 * itself. A study page fills the screen and scrolls below the header; any other
 * page scrolls as a whole.
 */
export function App() {
  const pathname = usePathname()
  const address = pathname + useSearch()
  const studyPageOf = sourceIdIn(pathname, "study")
  // The source whose own page is shown: its JSON page or the page viewer.
  const ownPageOf =
    sourceIdIn(pathname, "json") ?? sourcePageIn(pathname)?.sourceId ?? null
  const cardsPageOf = sourceIdIn(pathname, "cards")
  // The switcher is rendered in one place, so it stays from one page to another.
  const switcherOf = ownPageOf ?? cardsPageOf
  const pomodoro = usePomodoro()
  // Kept here, so the choices last until the app is loaded anew.
  const [usageFilters, setUsageFilters] = useState(startingFilters)
  useUsageTelemetry()

  return (
    <SourceWordsProvider>
      <TurnSlotProvider>
        <div
          className={cn(
            "flex flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]",
            studyPageOf === null ? "min-h-svh" : "h-dvh"
          )}
        >
          <header className="flex items-center justify-between gap-2 border-b px-4 py-4 sm:gap-4 sm:px-6">
            <nav
              aria-label="Main"
              className="flex min-w-0 items-center gap-2 sm:gap-3"
            >
              <AppLink
                href="/"
                className="shrink-0 rounded-lg font-heading text-lg font-semibold text-strong-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Learn language
              </AppLink>
              {studyPageOf !== null && (
                <SourceSwitcher sourceId={studyPageOf} />
              )}
              {switcherOf !== null && (
                <SourceListSwitcher
                  sourceId={switcherOf}
                  pathOf={(source) => {
                    if (cardsPageOf !== null) return cardsPagePath(source.id)
                    // Chosen again, the source shown stays at its page, also at
                    // one that is still loading.
                    return source.id === ownPageOf
                      ? address
                      : ownPagePath(source)
                  }}
                />
              )}
            </nav>
            <ProfileMenu>
              {studyPageOf !== null && pomodoro.pomodoro !== null && (
                <PomodoroEntries
                  pomodoro={pomodoro.pomodoro}
                  knownAt={pomodoro.knownAt}
                  disabled={pomodoro.saving}
                  onChange={pomodoro.change}
                />
              )}
            </ProfileMenu>
          </header>
          <div
            className={cn(
              // However many alerts there are, the card and its controls keep
              // the rest of the screen.
              studyPageOf !== null && "max-h-[25dvh] shrink-0 overflow-y-auto"
            )}
          >
            <BillingAlerts />
          </div>
          {studyPageOf !== null && pomodoro.loadFailed && (
            <PomodoroAlert onRetry={pomodoro.retry} />
          )}
          <main
            className={
              studyPageOf === null
                ? "mx-auto w-full max-w-7xl p-6"
                : // Positioned, so visually hidden texts scroll with it instead of
                  // making the page higher.
                  "relative min-h-0 flex-1 overflow-y-auto"
            }
          >
            {page(
              pathname,
              studyPageOf,
              () => pomodoro.change("start"),
              usageFilters,
              setUsageFilters
            )}
          </main>
          <StudyPomodoro
            pomodoro={pomodoro.pomodoro}
            knownAt={pomodoro.knownAt}
            visible={studyPageOf !== null}
          />
        </div>
      </TurnSlotProvider>
    </SourceWordsProvider>
  )
}

/**
 * The page at `pathname`; `studyPageOf` is the source whose study page it is, if
 * any, which calls `onSessionOpen` when a study session opens. `usageFilters`
 * are those of the Model Usage page, which changes them with `onUsageFilter`.
 */
function page(
  pathname: string,
  studyPageOf: string | null,
  onSessionOpen: () => void,
  usageFilters: UsageFilters,
  onUsageFilter: (filters: UsageFilters) => void
): ReactNode {
  if (pathname === "/") {
    return <HomePage />
  }
  if (pathname === "/sources") {
    return <SourcesPage />
  }
  if (pathname === "/cards-in-review") {
    return <CardsInReviewPage />
  }
  if (pathname === "/model-usage") {
    return <ModelUsagePage filters={usageFilters} onFilter={onUsageFilter} />
  }
  if (isSettingsPath(pathname)) {
    return <SettingsPage pathname={pathname} />
  }
  const jsonPageOf = sourceIdIn(pathname, "json")
  if (jsonPageOf !== null) {
    return <JsonSourcePage key={jsonPageOf} sourceId={jsonPageOf} />
  }
  const cardsPageOf = sourceIdIn(pathname, "cards")
  if (cardsPageOf !== null) {
    return <CardsPage key={cardsPageOf} sourceId={cardsPageOf} />
  }
  const wordsPageOf = sourceIdIn(pathname, "words")
  if (wordsPageOf !== null) {
    return <WordTriagePage key={wordsPageOf} sourceId={wordsPageOf} />
  }
  const storiesPageOf = sourceIdIn(pathname, "stories")
  if (storiesPageOf !== null) {
    return <StoriesPage key={storiesPageOf} sourceId={storiesPageOf} />
  }
  const storyPageOf = storyIn(pathname)
  if (storyPageOf !== null) {
    const { sourceId, storyId } = storyPageOf
    return (
      <StoryPage
        key={`${sourceId}/${storyId}`}
        sourceId={sourceId}
        storyId={storyId}
      />
    )
  }
  const sourcePage = sourcePageIn(pathname)
  if (sourcePage !== null) {
    const { sourceId, page } = sourcePage
    return (
      <SourcePageViewer
        key={sourceId}
        sourceId={sourceId}
        requestedPage={page}
      />
    )
  }
  const cardPageOf = cardIn(pathname)
  if (cardPageOf !== null) {
    const { sourceId, cardId } = cardPageOf
    return (
      <EditCardPage
        key={`${sourceId}/${cardId}`}
        sourceId={sourceId}
        cardId={cardId}
      />
    )
  }
  if (studyPageOf !== null) {
    return (
      <StudyPage
        key={studyPageOf}
        sourceId={studyPageOf}
        onSessionOpen={onSessionOpen}
      />
    )
  }
  return <NotFound />
}

/**
 * The identifier of the source whose page `/sources/<id>/<page>` the path is,
 * or `null` when it is not that page or the identifier is not validly encoded.
 * The identifier may be empty, so the segment may be too.
 */
function sourceIdIn(pathname: string, page: string): string | null {
  return (
    decodedSegments(new RegExp(`^/sources/([^/]*)/${page}$`), pathname)?.[0] ??
    null
  )
}

/**
 * The card whose Edit Card page `/sources/<sourceId>/cards/<cardId>` the path
 * is, or `null` when it is not that page or an identifier is not validly
 * encoded. A source identifier may be empty, a card's may not.
 */
function cardIn(pathname: string): { sourceId: string; cardId: string } | null {
  const segments = decodedSegments(
    /^\/sources\/([^/]*)\/cards\/([^/]+)$/,
    pathname
  )
  return segments && { sourceId: segments[0], cardId: segments[1] }
}

/**
 * The story whose page `/sources/<sourceId>/stories/<storyId>` the path is, or
 * `null` when it is not that page or an identifier is not validly encoded.
 */
function storyIn(
  pathname: string
): { sourceId: string; storyId: string } | null {
  const segments = decodedSegments(
    /^\/sources\/([^/]*)\/stories\/([^/]+)$/,
    pathname
  )
  return segments && { sourceId: segments[0], storyId: segments[1] }
}

/**
 * The page of a source that the path `/sources/<sourceId>/pages/<page>` names, or
 * `null` when it is not such a path or the identifier is not validly encoded. The
 * page is any whole number, also one the source does not have, cut to those
 * JavaScript counts exactly.
 */
function sourcePageIn(
  pathname: string
): { sourceId: string; page: number } | null {
  const segments = decodedSegments(
    /^\/sources\/([^/]*)\/pages\/(-?\d+)$/,
    pathname
  )
  if (!segments) {
    return null
  }
  const page = Math.min(
    Math.max(Number(segments[1]), Number.MIN_SAFE_INTEGER),
    Number.MAX_SAFE_INTEGER
  )
  return { sourceId: segments[0], page }
}

/**
 * The path segments `pattern` captures, decoded, or `null` when the path does
 * not match or a segment is not validly encoded.
 */
function decodedSegments(pattern: RegExp, pathname: string): string[] | null {
  const match = pattern.exec(pathname)
  if (!match) {
    return null
  }
  try {
    return match.slice(1).map(decodeURIComponent)
  } catch {
    return null
  }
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
