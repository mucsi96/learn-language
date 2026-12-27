import {
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import {
  isPaused,
  type Pomodoro,
  type PomodoroAction,
  usePomodoroProgress,
} from "./pomodoro"

/**
 * The profile menu's entries about `pomodoro`, for the actions its state allows.
 * `knownAt` is when the app learned of this Pomodoro.
 */
export function PomodoroEntries({
  pomodoro,
  knownAt,
  onChange,
}: {
  pomodoro: Pomodoro
  knownAt: number
  onChange: (action: PomodoroAction) => void
}) {
  const timeIsUp = usePomodoroProgress(pomodoro, knownAt) === 100
  const paused = isPaused(pomodoro)

  return (
    <DropdownMenuGroup>
      <DropdownMenuItem onClick={() => onChange("reset")}>
        Reset Pomodoro
      </DropdownMenuItem>
      {/* One entry for both, so it keeps the focus when its action changes. */}
      {!timeIsUp && (
        <DropdownMenuItem onClick={() => onChange(paused ? "resume" : "pause")}>
          {paused ? "Resume Pomodoro" : "Pause Pomodoro"}
        </DropdownMenuItem>
      )}
    </DropdownMenuGroup>
  )
}
