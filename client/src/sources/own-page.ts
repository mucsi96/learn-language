import { cardsPagePath } from "@/cards/api"
import { sourcePagePath } from "@/source-pages/api"
import { storiesPagePath } from "@/stories/api"
import { wordsPagePath } from "@/word-triage/api"
import { jsonPagePath, type Source } from "./api"

/**
 * The actions menu's entry for the source's material: "Pages" leads to the PDF
 * or the page images where the learner left them, or to the page to import cards
 * on, "Import Words" to the words to decide on, and "Stories" to the stories of
 * an audio collection. The cards of a book come from lookups, so it has no such
 * entry.
 */
export function materialEntry(
  source: Source
): { name: "Pages" | "Import Words" | "Stories"; path: string } | null {
  switch (source.sourceType) {
    case "PDF":
    case "IMAGES":
      return {
        name: "Pages",
        path: sourcePagePath(source.id, source.openingPage),
      }
    case "EBOOK_DICTIONARY":
      return null
    case "WORD_TRIAGE":
      return { name: "Import Words", path: wordsPagePath(source.id) }
    case "AUDIO_COLLECTION":
      return { name: "Stories", path: storiesPagePath(source.id) }
    default:
      return { name: "Pages", path: jsonPagePath(source.id) }
  }
}

/**
 * The page where the learner works on the source's material: where its entry in
 * the actions menu leads, or the drafts of a source without one.
 */
export function ownPagePath(source: Source): string {
  return materialEntry(source)?.path ?? cardsPagePath(source.id, "draft")
}
