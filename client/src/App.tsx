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
    <div className="flex min-h-svh flex-col">
      {/* Like legacy, below 600px the right-hand group dissolves into the
          wrapping row, so the selector and profile buttons wrap on their own. */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-4 sm:px-6">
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
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-6">
        {page(pathname, studySourceId)}
      </main>
      <Notifications />
    </div>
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
