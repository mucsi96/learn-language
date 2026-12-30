import { useId } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { useChangeFrontAudio, useFrontAudio } from "./front-audio"

/**
 * Turns the audio of the cards' Hungarian front off and on. Nothing is shown
 * until the choice is known, so it never shows a wrong one.
 */
export function FrontAudioSwitch() {
  const id = useId()
  const isEnabled = useFrontAudio()
  const changeFrontAudio = useChangeFrontAudio()
  if (isEnabled === undefined) return null
  return (
    <Field orientation="horizontal">
      <Switch
        id={id}
        checked={isEnabled}
        onCheckedChange={(isEnabled) => changeFrontAudio.mutate(isEnabled)}
      />
      <FieldLabel htmlFor={id}>Front audio</FieldLabel>
    </Field>
  )
}
