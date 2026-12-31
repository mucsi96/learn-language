import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useEffectEvent, useReducer } from "react"
import { refreshDailyImageLimit } from "@/usage-limits/api"
import { fetchApi } from "@/lib/api"
import { reportFailure } from "@/lib/query-client"
import { refreshBillingIssues } from "@/provider-billing/api"
import type { EditablePicture } from "./api"

/** A picture that was asked for. Once made, it has the job's identifier. */
type Job = {
  id: string
  /** The name of the model that makes it. */
  model: string
}

/**
 * How far a job is; a failed one says why, as shown to the learner, and whether
 * that is a provider's billing refusal.
 */
type JobProgress = { id: string } & (
  | { status: "PENDING" | "COMPLETED" }
  | { status: "FAILED"; error: string; billing: boolean }
)

/** The place of a picture that is not among the example's yet, before those of its click that `before` identifies. */
export type PictureToCome = Job & { making: true; before: string[] }

type RunAction = { type: "start"; jobs: Job[] } | { type: "end" }

/** The pictures of one click, in order, after `action`; `null` while none are being made. */
function runAfter(_run: Job[] | null, action: RunAction): Job[] | null {
  return action.type === "start" ? action.jobs : null
}

const pollMs = 1000
const maxFailedReads = 30

/**
 * Makes new pictures for an example with its German `sentence` as it reads at
 * the click, one click at a time. `start` does nothing for a blank sentence.
 * With a `context` the pictures show what it says instead of the sentence.
 *
 * `onReady` gets each picture as soon as it is ready, unmarked, to be added to
 * the example's `pictures`, with the identifiers of the click's later pictures,
 * `before` which it belongs. `slots` are the places of those not added yet.
 *
 * `onFinished` is called after that, once all of the click are finished, also
 * when there was nothing to make. It is not called when every picture failed or
 * their state can no longer be read.
 * Failures are reported once per click: the first billing refusal, else the last
 * failure, because the daily limit cuts off the end of a click. Each billing
 * refusal has the billing alerts checked at once. Whether the daily limit is
 * reached is checked again after each click. Leaving the page forgets the pictures
 * still to come.
 */
export function usePictureMaking({
  sentence,
  pictures,
  onReady,
  onFinished,
}: {
  sentence: string
  pictures: EditablePicture[]
  onReady: (picture: EditablePicture, before: string[]) => void
  onFinished?: () => void
}) {
  const queryClient = useQueryClient()
  const [run, dispatch] = useReducer(runAfter, null)
  const request = useMutation({
    mutationFn: (subject: { sentence: string; context?: string }) =>
      fetchApi<Job[]>("/api/image-generation-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subject),
      }),
    // The limit may have been reached elsewhere since the page was opened.
    onError: () => void refreshDailyImageLimit(queryClient),
  })
  const jobs = run ?? []
  const { data: progress = [], isError: lostTrack } = useJobProgress(jobs)

  const statusOf = (id: string) =>
    progress.find((job) => job.id === id)?.status ?? "PENDING"
  const slots = jobs.flatMap((job, index): PictureToCome[] =>
    statusOf(job.id) === "FAILED" || pictures.some(({ id }) => id === job.id)
      ? []
      : [
          {
            ...job,
            making: true,
            before: jobs.slice(index + 1).map(({ id }) => id),
          },
        ]
  )
  const over =
    run !== null &&
    (lostTrack || jobs.every(({ id }) => statusOf(id) !== "PENDING"))

  const handOverReady = useEffectEvent(() => {
    for (const { id, model, before } of slots) {
      if (statusOf(id) === "COMPLETED")
        onReady({ id, model, isFavorite: false }, before)
    }
  })
  // After every render: a picture handed over is among `pictures` in the next one.
  useEffect(() => handOverReady())

  // In the pictures' order, which `progress` does not have.
  const failures = jobs.flatMap(({ id }) => {
    const job = progress.find((job) => job.id === id)
    return job?.status === "FAILED" ? [job] : []
  })
  const billingRefusals = failures.filter((job) => job.billing)
  useEffect(() => {
    if (billingRefusals.length > 0) void refreshBillingIssues(queryClient)
  }, [billingRefusals.length, queryClient])

  const finish = useEffectEvent(() => {
    // Else the query client has reported why the jobs can no longer be followed.
    if (!lostTrack) {
      const failure = billingRefusals[0] ?? failures.at(-1)
      if (failure) reportFailure(new Error(failure.error))
      const anyMade = jobs.some(({ id }) => statusOf(id) === "COMPLETED")
      if (anyMade || jobs.length === 0) onFinished?.()
    }
    void refreshDailyImageLimit(queryClient)
    dispatch({ type: "end" })
  })
  // Declared after handing over, so the last picture is there before `onFinished`.
  useEffect(() => {
    if (over) finish()
  }, [over])

  return {
    start: (context?: string) => {
      if (sentence.trim() === "") return
      request.mutate(
        { sentence, context },
        { onSuccess: (jobs) => dispatch({ type: "start", jobs }) }
      )
    },
    busy: request.isPending || run !== null,
    slots,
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
