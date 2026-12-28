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

/** The company that runs a model. */
export type Provider = "OPENAI" | "ANTHROPIC" | "XAI" | "GOOGLE"

/** An offered chat model with the tasks it is enabled for. */
export type ChatModel = {
  name: string
  provider: Provider
  enabledTasks: ChatTask[]
}

/** Enables or disables the models named `models` for `task`. */
type ModelChoice = {
  task: ChatTask
  models: string[]
  enabled: boolean
}

/** Names both the saved choices and the saving of new ones. */
const chatModelsKey = ["chat-model-settings"]

/** `models` as they are once `choice` is made. */
function withChoice(models: ChatModel[], choice: ModelChoice): ChatModel[] {
  return models.map((model) => {
    if (!choice.models.includes(model.name)) return model
    const otherTasks = model.enabledTasks.filter((task) => task !== choice.task)
    return {
      ...model,
      enabledTasks: choice.enabled ? [...otherTasks, choice.task] : otherTasks,
    }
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
  // In the order the choices were made, so the last one for a switch wins.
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
    // One at a time, so the server too ends up with the last choice for a switch.
    scope: { id: "chat-model-settings" },
    mutationFn: (choice: ModelChoice) =>
      fetchApi<void>("/api/chat-model-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(choice),
      }),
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
