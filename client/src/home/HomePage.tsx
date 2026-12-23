import { useDocumentTitle } from "@/lib/title"

/** The legacy home page's welcome. Its source list arrives with the sources feature. */
export function HomePage() {
  useDocumentTitle()

  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Welcome to Learn Language
      </h1>
      <p className="mt-2 text-muted-foreground">
        Select a source to start learning:
      </p>
    </>
  )
}
