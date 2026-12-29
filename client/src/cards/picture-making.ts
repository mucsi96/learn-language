import { useMutation, useQuery } from "@tanstack/react-query"
import { useEffect, useEffectEvent, useReducer } from "react"
import { fetchApi } from "@/lib/api"
import { reportFailure } from "@/lib/query-client"
import type { EditablePicture } from "./api"

/** A picture that was asked for. Once made, it has the job's identifier. */
type Job = {
  id: string
  /** The name of the model that makes it. */
  model: string
}

/** How far a job is; a failed one says why, as shown to the learner. */
type JobProgress = { id: string } & (
  { status: "PENDING" | "COMPLETED" } | { status: "FAILED"; error: string }
)

/** The place of a picture that is still being made. */
export type PictureToCome = Job & { making: true }

/** The pictures of one click, in order, and those of them marked as favourites so far. */
type Run = { jobs: Job[]; favourites: string[] }

type RunAction =
  | { type: "start"; jobs: Job[] }
  | { type: "toggleFavourite"; id: string }
  | { type: "end" }

/** The run after `action`; `null` while no pictures are being made. */
function runAfter(run: Run | null, action: RunAction): Run | null {
  switch (action.type) {
    case "start":
      return { jobs: action.jobs, favourites: [] }
    case "toggleFavourite":
      return (
        run && {
          ...run,
          favourites: run.favourites.includes(action.id)
            ? run.favourites.filter((id) => id !== action.id)
            : [...run.favourites, action.id],
        }
      )
    case "end":
      return null
  }
}

const pollMs = 1000
const maxFailedReads = 30

/**
 * Makes new pictures for an example with its German `sentence` as it reads at
 * the click, one click at a time. `start` does nothing for a blank sentence.
 * `slots` are the pictures of the click ready so far, which can already be
 * marked with `toggleFavourite`, and the places of those to come.
 *
 * Once all are finished, the slots are given up and `onFinished` gets the
 * pictures made: none when there was nothing to make. It is not called when
 * every picture failed or their state can no longer be read. Failures are
 * reported once per click. Leaving the page forgets the pictures.
 */
export function usePictureMaking({
  sentence,
  onFinished,
}: {
  sentence: string
  onFinished: (pictures: EditablePicture[]) => void
}) {
  const [run, dispatch] = useReducer(runAfter, null)
  const request = useMutation({
    mutationFn: (sentence: string) =>
      fetchApi<Job[]>("/api/image-generation-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentence }),
      }),
  })
  const { jobs, favourites } = run ?? { jobs: [], favourites: [] }
  const { data: progress = [], isError: lostTrack } = useJobProgress(jobs)

  const statusOf = (job: Job) =>
    progress.find(({ id }) => id === job.id)?.status ?? "PENDING"
  const slots = jobs.flatMap((job): (EditablePicture | PictureToCome)[] => {
    switch (statusOf(job)) {
      case "PENDING":
        return [{ ...job, making: true }]
      case "COMPLETED":
        return [{ ...job, isFavorite: favourites.includes(job.id) }]
      case "FAILED":
        return []
    }
  })
  const over = run !== null && (lostTrack || !slots.some(isToCome))

  const finish = useEffectEvent(() => {
    // Else the query client has reported why the jobs can no longer be followed.
    if (!lostTrack) {
      const pictures = slots.flatMap((slot) => (isToCome(slot) ? [] : [slot]))
      const failure = progress.find((job) => job.status === "FAILED")
      if (failure) reportFailure(new Error(failure.error))
      if (pictures.length > 0 || jobs.length === 0) onFinished(pictures)
    }
    dispatch({ type: "end" })
  })
  useEffect(() => {
    if (over) finish()
  }, [over])

  return {
    start: () => {
      if (sentence.trim() === "") return
      request.mutate(sentence, {
        onSuccess: (jobs) => dispatch({ type: "start", jobs }),
      })
    },
    busy: request.isPending || run !== null,
    slots,
    toggleFavourite: (id: string) => dispatch({ type: "toggleFavourite", id }),
  }
}

/** Whether the picture is still being made. */
export function isToCome(
  picture: EditablePicture | PictureToCome
): picture is PictureToCome {
  return "making" in picture
}

/**
 * How far the jobs are, asked every second until all are finished, also while
 * the tab is hidden. It fails once 30 retries in a row brought no answer.
 */
function useJobProgress(jobs: Job[]) {
  const ids = jobs.map((job) => job.id)
  return useQuery({
    queryKey: ["image-generation-jobs", ids],
    queryFn: () =>
      fetchApi<JobProgress[]>(
        `/api/image-generation-jobs?${new URLSearchParams(ids.map((id) => ["id", id]))}`
      ),
    enabled: ids.length > 0,
    refetchInterval: ({ state: { data, status } }) =>
      status === "error" || data?.every((job) => job.status !== "PENDING")
        ? false
        : pollMs,
    refetchIntervalInBackground: true,
    retry: maxFailedReads,
    retryDelay: pollMs,
  })
}
