import { cardsPagePath } from "@/cards/api"
import { sourcePagePath } from "@/source-pages/api"
import { jsonPagePath, type Source } from "./api"

/**
 * Where "Pages" leads: to the PDF or the page images where the learner left
 * them, or to the page to import cards on. The cards of a book come from
 * lookups, so it has none of these.
 */
export function pagesPath(source: Source): string | null {
  switch (source.sourceType) {
    case "PDF":
    case "IMAGES":
      return sourcePagePath(source.id, source.openingPage)
    case "EBOOK_DICTIONARY":
      return null
    default:
      return jsonPagePath(source.id)
  }
}

/**
 * The page where the learner works on the source's material: where "Pages"
 * leads, or the drafts of a source without pages.
 */
export function ownPagePath(source: Source): string {
  return pagesPath(source) ?? cardsPagePath(source.id, "draft")
}
