import {
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { isPaused, type Pomodoro, type PomodoroAction } from "./pomodoro"

/** The profile menu's entries about `pomodoro`, for the actions its state allows. */
export function PomodoroEntries({
  pomodoro,
  onChange,
}: {
  pomodoro: Pomodoro
  onChange: (action: PomodoroAction) => void
}) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuItem onClick={() => onChange("reset")}>
        Reset Pomodoro
      </DropdownMenuItem>
      {isPaused(pomodoro) && (
        <DropdownMenuItem onClick={() => onChange("resume")}>
          Resume Pomodoro
        </DropdownMenuItem>
      )}
    </DropdownMenuGroup>
  )
}
