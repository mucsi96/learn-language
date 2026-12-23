import type { ReactNode } from "react"
import { AppLink, NavLink } from "@/components/nav-link"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { HomePage } from "@/home/HomePage"
import { usePathname } from "@/lib/location"
import { ProfileMenu } from "@/profile/ProfileMenu"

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
      <main className="mx-auto w-full max-w-7xl p-6">{page(pathname)}</main>
    </div>
  )
}

function page(pathname: string): ReactNode {
  if (pathname === "/") {
    return <HomePage />
  }
  return <NotFound />
}

function NotFound() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Page not found</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <NavLink href="/" current={false}>
          Go to the home page
        </NavLink>
      </EmptyContent>
    </Empty>
  )
}
