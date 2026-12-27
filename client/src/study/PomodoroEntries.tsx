import {
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import type { PomodoroAction } from "./pomodoro"

/** The profile menu's entries about the learner's Pomodoro. */
export function PomodoroEntries({
  onChange,
}: {
  onChange: (action: PomodoroAction) => void
}) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuItem onClick={() => onChange("reset")}>
        Reset Pomodoro
      </DropdownMenuItem>
    </DropdownMenuGroup>
  )
}
