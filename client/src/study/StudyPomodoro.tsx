import { cn } from "@/lib/utils"
import { type Pomodoro, usePomodoroProgress } from "./pomodoro"

/**
 * The progress of `pomodoro`, as a thin bar over the bottom edge of the screen.
 * It takes no room and lets clicks through. When the time is up the full bar
 * blinks and the break is announced. Rendered on every page and only shown when
 * `visible`, so its progress is up to date as soon as a study page opens.
 * `knownAt` is when the app learned of this Pomodoro.
 */
export function StudyPomodoro({
  pomodoro,
  knownAt,
  visible,
}: {
  pomodoro: Pomodoro | null
  knownAt: number
  visible: boolean
}) {
  const progress = usePomodoroProgress(pomodoro, knownAt)
  const timeIsUp = progress === 100

  return (
    <>
      {/* Always there, since screen readers may miss a status that appears with its text. */}
      <p role="status" className="sr-only">
        {visible && timeIsUp && "Time for a break!"}
      </p>
      {visible && progress !== null && (
        <div
          role="progressbar"
          aria-label="Study Pomodoro"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.floor(progress)}
          className={cn(
            "pointer-events-none fixed inset-x-0 bottom-0 h-1.5 bg-secondary",
            timeIsUp && "motion-safe:animate-pomodoro-blink"
          )}
        >
          <div
            className="h-full bg-primary"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </>
  )
}
