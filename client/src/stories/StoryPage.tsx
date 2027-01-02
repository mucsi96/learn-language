import { useId, type ReactNode } from "react"
import { AppLink } from "@/components/nav-link"
import { Spinner } from "@/components/ui/spinner"
import { germanOrder } from "@/lib/sorting"
import { useSource } from "@/sources/api"
import { storiesPagePath, useStory, type Story, type StoryWord } from "./api"
import { ReadingFailed } from "./ReadingFailed"
import { StoriesFrame } from "./StoriesFrame"

/** The page of one story of an audio collection: its words and its text. */
export function StoryPage({
  sourceId,
  storyId,
}: {
  sourceId: string
  storyId: string
}) {
  const source = useSource(sourceId)
  const story = useStory(sourceId, storyId)

  function content(): ReactNode {
    // The story is shown with the source's level, so it waits for it.
    if (story.isPending || (story.data && source.isPending)) {
      return (
        <Spinner
          aria-label="Retrieving content"
          className="size-6 self-center"
        />
      )
    }
    if (!story.data) {
      return (
        <ReadingFailed
          message="Content could not be retrieved."
          onRetry={() => void story.refetch()}
        />
      )
    }
    return (
      <StoryContent
        story={story.data}
        level={source.data?.languageLevel || "Level unavailable"}
      />
    )
  }

  return (
    // Until the source is read, and for an unknown one, the identifier stands in.
    <StoriesFrame
      sourceId={sourceId}
      sourceName={source.data?.name ?? sourceId}
    >
      <AppLink
        href={storiesPagePath(sourceId)}
        className="self-start rounded-lg py-1 text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Back to Stories
      </AppLink>
      {content()}
    </StoriesFrame>
  )
}

function StoryContent({ story, level }: { story: Story; level: string }) {
  const headingId = useId()

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2
          id={headingId}
          lang="de"
          className="font-heading text-lg font-semibold wrap-anywhere text-strong-foreground"
        >
          {story.title}
        </h2>
        <p className="text-sm text-muted-foreground">{level}</p>
      </header>
      {story.status === "prepared" && (
        <>
          <Transcript text={story.transcript} />
          <Vocabulary words={story.words} />
        </>
      )}
    </article>
  )
}

/** The story's `text`, which the learner opens and closes. */
function Transcript({ text }: { text: string }) {
  return (
    <details className="rounded-xl border bg-card text-card-foreground">
      <summary className="cursor-pointer rounded-xl px-4 py-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        Transcript used
      </summary>
      <p
        lang="de"
        className="max-w-prose px-4 pb-4 wrap-anywhere whitespace-pre-line"
      >
        {text}
      </p>
    </details>
  )
}

/** The `words` in German alphabetical order, each with its sentences. */
function Vocabulary({ words }: { words: StoryWord[] }) {
  const headingId = useId()
  const inOrder = words.toSorted((a, b) =>
    germanOrder.compare(a.lemma, b.lemma)
  )

  return (
    <section className="flex flex-col gap-3">
      <h3
        id={headingId}
        className="font-heading font-semibold text-strong-foreground"
      >
        Story vocabulary
      </h3>
      <ul
        aria-labelledby={headingId}
        className="divide-y rounded-xl border bg-card text-card-foreground"
      >
        {inOrder.map(({ lemma, sentences }) => (
          <li
            key={lemma}
            lang="de"
            className="flex flex-col gap-1 px-4 py-3 wrap-anywhere"
          >
            <p className="font-medium text-strong-foreground">{lemma}</p>
            {sentences.map((sentence) => (
              <p key={sentence} className="text-sm text-muted-foreground">
                {sentence}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </section>
  )
}
