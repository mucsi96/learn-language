import { cn } from "cn"
import type { ReactNode } from "react"
import { AppLink } from "@/components/nav-link"
import { Notifications } from "@/components/notifications"
import { HomePage } from "@/home/HomePage"
import { usePathname } from "@/lib/location"
import { ProfileMenu } from "@/profile/ProfileMenu"
import { SourceSelector } from "@/sources/SourceSelector"
import { SourcesPage } from "@/sources/SourcesPage"
import { StudyPage } from "@/study/StudyPage"

export function App() {
  const pathname = usePathname()
  const studySourceId = matchStudy(pathname)

  return (
    <div
      className={cn(
        "flex flex-col",
        studySourceId ? "h-dvh overflow-hidden" : "min-h-svh"
      )}
    >
      {/* Like legacy, below 600px the right-hand group dissolves into the
          wrapping row, so the selector and profile buttons wrap on their own. */}
      {/* Like legacy's toolbar, the header grows by the top safe-area inset
          and keeps clear of the side insets on every page. */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pt-[calc(1rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-4 pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))]">
        <AppLink
          href="/"
          className="rounded-lg font-heading text-lg font-semibold text-strong-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Learn language
        </AppLink>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-4 max-[599px]:contents">
          {studySourceId && <SourceSelector sourceId={studySourceId} />}
          <ProfileMenu />
        </div>
      </header>
      <main className={mainClassName(studySourceId !== null)}>
        {page(pathname, studySourceId)}
      </main>
      <Notifications />
    </div>
  )
}

/**
 * Like legacy, the study page's `main` takes the height the header leaves and
 * is the only part that scrolls, clear of the side and bottom insets; other
 * pages keep their padding, at least the insets.
 */
function mainClassName(isStudy: boolean): string {
  return cn(
    "mx-auto flex w-full max-w-7xl flex-1 flex-col",
    isStudy
      ? "min-h-0 overflow-auto overscroll-contain pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
      : "p-6 pr-[max(1.5rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1.5rem,env(safe-area-inset-left))]"
  )
}

/** Like legacy, an unknown path keeps the shell and leaves the page area empty. */
function page(pathname: string, studySourceId: string | null): ReactNode {
  switch (pathname) {
    case "/":
      return <HomePage />
    case "/sources":
      return <SourcesPage />
    default:
      return studySourceId ? (
        <StudyPage key={studySourceId} sourceId={studySourceId} />
      ) : null
  }
}

/** The source id of a study page path (`/sources/{id}/study`), else null. */
function matchStudy(pathname: string): string | null {
  const study = /^\/sources\/([^/]+)\/study$/.exec(pathname)
  return study && decodePathSegment(study[1]!)
}

/** A malformed escape (`%E0`) matches no page instead of breaking the app. */
function decodePathSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}
