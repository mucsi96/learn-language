import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import type { Gender, WordType } from "@/study/api"
import { genderColors, wordTypeNames } from "@/study/vocabulary"
import { WordTypeLabel } from "@/study/WordTypeLabel"
import type { WaitingWord } from "./api"

/**
 * The flashcard with the word to decide on and a sentence. Clicking it turns it
 * to its back, which adds the article, the gender's colour, the word type and
 * how often the word occurs. Another `word` starts on the front. Longer content
 * scrolls inside. Up to two of the words that `follow` show behind it.
 */
export function WordCard({
  word,
  follow,
}: {
  word: WaitingWord
  follow: WaitingWord[]
}) {
  const [turnedId, setTurnedId] = useState<number | null>(null)
  const turned = turnedId === word.id
  const card = useRef<HTMLDivElement>(null)

  // The card stays from word to word, so that it keeps the focus, and with it
  // how far it was scrolled.
  useLayoutEffect(() => {
    card.current?.scrollTo(0, 0)
  }, [word.id])

  return (
    // The room below is there without cards behind, too, so that the buttons
    // stay where they are.
    <div className="relative isolate pb-6">
      <div
        ref={card}
        className="h-64 overflow-y-auto rounded-xl border bg-card text-center text-card-foreground has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50 sm:h-72"
      >
        <div className="relative flex min-h-full flex-col gap-3 p-4 sm:p-6">
          {/* Above the content instead of around it, as headings inside a button
              are not read as headings. */}
          <button
            type="button"
            aria-label="Flashcard"
            aria-pressed={turned}
            className="absolute inset-0 cursor-pointer outline-none"
            onClick={() => setTurnedId(turned ? null : word.id)}
          />
          {/* Read out when it changes, as the focus stays where it is. */}
          <div
            aria-live="polite"
            lang="de"
            className="my-auto flex flex-col gap-3 wrap-anywhere"
          >
            <h2
              className={cn(
                "font-heading text-2xl font-semibold",
                turned && articleColor(word.article)
              )}
            >
              {turned && word.article !== null
                ? `${word.article} ${word.lemma}`
                : word.lemma}
            </h2>
            {word.sentence !== null && <p>{word.sentence}</p>}
          </div>
          {/* It has its height on the front, too, so that turning moves nothing. */}
          <div className="flex min-h-7 flex-wrap items-center justify-center gap-3">
            {turned && <Details word={word} />}
          </div>
        </div>
      </div>
      {follow.slice(0, 2).map(({ id, lemma }, index) => (
        <div
          key={id}
          aria-hidden
          inert
          lang="de"
          className={cn(
            "absolute flex items-center justify-center overflow-hidden rounded-xl border bg-card p-4 text-center font-heading text-2xl font-semibold wrap-anywhere text-card-foreground",
            index === 0
              ? "inset-x-3 top-3 bottom-3 -z-10"
              : "inset-x-6 top-6 bottom-0 -z-20"
          )}
        >
          {lemma}
        </div>
      ))}
    </div>
  )
}

function Details({ word: { wordType, count } }: { word: WaitingWord }) {
  const knownType = wordType === null ? null : toWordType(wordType)
  return (
    <>
      {knownType && <WordTypeLabel wordType={knownType} />}
      <span
        role="img"
        aria-label={`${count} occurrences in the source`}
        className="text-sm text-muted-foreground tabular-nums"
      >
        {count}×
      </span>
    </>
  )
}

/** The word type a list means by `name`, in upper or lower case; `null` for any other name. */
function toWordType(name: string): WordType | null {
  const wordType = name.toUpperCase()
  return wordType in wordTypeNames ? (wordType as WordType) : null
}

const articleGenders = new Map<string | null, Gender>([
  ["der", "MASCULINE"],
  ["die", "FEMININE"],
  ["das", "NEUTER"],
])

/** The colour of a word with `article`, if it is one that stands for a gender. */
function articleColor(article: string | null): string | undefined {
  const gender = articleGenders.get(article)
  return gender && genderColors[gender]
}
