import { chatTaskNames } from "@/chat-model-settings/api"

/**
 * What the product makes or once made AI calls for, in the order to offer
 * them: the tasks of the chat models, those of other models and a retired one.
 */
export const tasks = [
  { value: "TRANSLATION", label: chatTaskNames.TRANSLATION },
  { value: "EXTRACTION", label: chatTaskNames.EXTRACTION },
  { value: "CLASSIFICATION", label: chatTaskNames.CLASSIFICATION },
  { value: "DUPLICATE_DETECTION", label: chatTaskNames.DUPLICATE_DETECTION },
  { value: "IMAGE_GENERATION", label: "Image Generation" },
  { value: "IMAGE_DESCRIPTION", label: chatTaskNames.IMAGE_DESCRIPTION },
  { value: "AUDIO_GENERATION", label: "Audio Generation" },
  { value: "EXPLANATION", label: chatTaskNames.EXPLANATION },
  { value: "ANSWER_CHECK", label: chatTaskNames.ANSWER_CHECK },
  { value: "TRANSCRIPTION", label: "Transcription" },
  { value: "LESSON_DESCRIPTION", label: chatTaskNames.LESSON_DESCRIPTION },
  { value: "CARD_GENERATION", label: chatTaskNames.CARD_GENERATION },
  {
    value: "SOURCE_CONTENT_EXTRACTION",
    label: "Source Content Extraction (retired)",
  },
] as const

/** A task a call can be looked up by. */
export type Task = (typeof tasks)[number]["value"]

/** The name the learner knows a call's task by; an unknown task goes by its stored name. */
export function taskName(task: string): string {
  return tasks.find(({ value }) => value === task)?.label ?? task
}
