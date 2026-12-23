import type { ReactNode } from "react"
import { AppLink } from "@/components/nav-link"
import { Notifications } from "@/components/notifications"
import { HomePage } from "@/home/HomePage"
import { usePathname } from "@/lib/location"
import { ProfileMenu } from "@/profile/ProfileMenu"
import { SourcesPage } from "@/sources/SourcesPage"
import { StudyPage } from "@/study/StudyPage"

export function App() {
  const pathname = usePathname()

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
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-6">
        {page(pathname)}
      </main>
      <Notifications />
    </div>
  )
}

/** Like legacy, an unknown path keeps the shell and leaves the page area empty. */
function page(pathname: string): ReactNode {
  switch (pathname) {
    case "/":
      return <HomePage />
    case "/sources":
      return <SourcesPage />
    default: {
      const study = /^\/sources\/([^/]+)\/study$/.exec(pathname)
      const sourceId = study && decodePathSegment(study[1]!)
      return sourceId ? <StudyPage key={sourceId} sourceId={sourceId} /> : null
    }
  }
}

/** A malformed escape (`%E0`) matches no page instead of breaking the app. */
function decodePathSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}
