import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** What the product uses a chat model for. */
export type ChatTask =
  | "TRANSLATION"
  | "EXTRACTION"
  | "CLASSIFICATION"
  | "DUPLICATE_DETECTION"
  | "IMAGE_DESCRIPTION"
  | "EXPLANATION"
  | "ANSWER_CHECK"
  | "LESSON_DESCRIPTION"
  | "CARD_GENERATION"

/** The name the learner knows each task by. */
export const chatTaskNames: Record<ChatTask, string> = {
  TRANSLATION: "Translation",
  EXTRACTION: "Extraction",
  CLASSIFICATION: "Classification",
  DUPLICATE_DETECTION: "Duplicate Detection",
  IMAGE_DESCRIPTION: "Image Description",
  EXPLANATION: "Explanation",
  ANSWER_CHECK: "Answer Check",
  LESSON_DESCRIPTION: "Lesson Description",
  CARD_GENERATION: "Card Generation",
}

/** The company that runs a model. */
export type Provider = "OPENAI" | "ANTHROPIC" | "XAI" | "GOOGLE"

/** An offered chat model with the tasks it is enabled for and those it is the primary model of. */
export type ChatModel = {
  name: string
  provider: Provider
  enabledTasks: ChatTask[]
  primaryTasks: ChatTask[]
}

/** Enables or disables the models named `models` for `task`. */
type EnabledChoice = {
  task: ChatTask
  models: string[]
  enabled: boolean
}

/** Makes the model named `model` the only primary one of `task`. */
type PrimaryChoice = {
  task: ChatTask
  model: string
}

type ModelChoice = EnabledChoice | PrimaryChoice

/** Names both the saved choices and the saving of new ones. */
const chatModelsKey = ["chat-model-settings"]

/** `models` as they are once `choice` is made, by the rules the server saves it with. */
function withChoice(models: ChatModel[], choice: ModelChoice): ChatModel[] {
  return models.map((model) => {
    const enabledTasks = model.enabledTasks.filter(
      (task) => task !== choice.task
    )
    const primaryTasks = model.primaryTasks.filter(
      (task) => task !== choice.task
    )
    if ("model" in choice) {
      return choice.model === model.name
        ? {
            ...model,
            enabledTasks: [...enabledTasks, choice.task],
            primaryTasks: [...primaryTasks, choice.task],
          }
        : { ...model, primaryTasks }
    }
    if (!choice.models.includes(model.name)) return model
    return choice.enabled
      ? { ...model, enabledTasks: [...enabledTasks, choice.task] }
      : { ...model, enabledTasks, primaryTasks }
  })
}

/**
 * Every offered model in the order to show them, as the learner has chosen:
 * choices still being saved already count, and one that fails no longer does.
 * `models` is `undefined` until they are loaded and when loading failed.
 */
export function useChatModels() {
  const { data, isPending } = useQuery({
    queryKey: chatModelsKey,
    queryFn: () => fetchApi<ChatModel[]>("/api/chat-model-settings"),
  })
  // In the order the choices were made, so the last one wins.
  const pendingChoices = useMutationState({
    filters: { mutationKey: chatModelsKey, status: "pending" },
    select: (mutation) => mutation.state.variables as ModelChoice,
  })
  return { models: data && pendingChoices.reduce(withChoice, data), isPending }
}

/** Saves a choice, which `useChatModels` shows at once. */
export function useSaveModelChoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: chatModelsKey,
    // One at a time, so the server too ends up with the last choice.
    scope: { id: "chat-model-settings" },
    mutationFn: (choice: ModelChoice) =>
      fetchApi<void>(
        "model" in choice
          ? "/api/chat-model-settings/primary"
          : "/api/chat-model-settings",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(choice),
        }
      ),
    onSuccess: async (_, choice) => {
      // A read still under way may answer with the state before this choice.
      await queryClient.cancelQueries({ queryKey: chatModelsKey })
      queryClient.setQueryData<ChatModel[]>(
        chatModelsKey,
        (models) => models && withChoice(models, choice)
      )
    },
  })
}
