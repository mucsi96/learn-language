import type { ReactNode } from "react"
import { pageTitle } from "@/lib/title"

/** What the pages about a source's stories have in common, around their own `children`. */
export function StoriesFrame({
  sourceName,
  children,
}: {
  sourceName: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-6">
      <title>{pageTitle("Source Content")}</title>
      <h1 className="font-heading text-2xl font-semibold wrap-anywhere text-strong-foreground">
        {sourceName}
      </h1>
      {children}
    </section>
  )
}
