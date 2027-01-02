import type { ReactNode } from "react"
import { cardsPagePath } from "@/cards/api"
import { NavLink } from "@/components/nav-link"
import { pageTitle } from "@/lib/title"
import { studyPagePath } from "@/sources/api"

/** What the pages about a source's stories have in common, around their own `children`. */
export function StoriesFrame({
  sourceId,
  sourceName,
  children,
}: {
  sourceId: string
  sourceName: string
  children: ReactNode
}) {
  const links = [
    { name: "Sources", path: "/sources" },
    { name: "Study vocabulary", path: studyPagePath(sourceId) },
    { name: "Draft cards", path: cardsPagePath(sourceId, "draft") },
  ]

  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle("Source Content")}</title>
      <nav aria-label="Content navigation">
        <ul className="flex flex-wrap gap-1">
          {links.map(({ name, path }) => (
            <li key={name}>
              <NavLink href={path} current={false} className="block">
                {name}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <h1 className="font-heading text-2xl font-semibold wrap-anywhere text-strong-foreground">
        {sourceName}
      </h1>
      {children}
    </section>
  )
}
