import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** An offered image model and how many images it makes per example; with 0 it is disabled. */
export type ImageModel = {
  name: string
  label: string
  imageCount: number
}

/** Sets the image count of the model named `model`. */
type CountChange = {
  model: string
  imageCount: number
}

/** Names both the saved counts and the saving of new ones. */
const imageModelsKey = ["image-model-settings"]

function withCount(
  models: ImageModel[],
  { model, imageCount }: CountChange
): ImageModel[] {
  return models.map((other) =>
    other.name === model ? { ...other, imageCount } : other
  )
}

/** Reads every offered model with its saved count, in the order to show them. */
export const fetchImageModels = () =>
  fetchApi<ImageModel[]>("/api/image-model-settings")

/**
 * Every offered model in the order to show them, with the count the learner
 * last set: counts still being saved already show, and one that fails no
 * longer does. `models` is `undefined` until they are loaded and when loading
 * failed.
 */
export function useImageModels() {
  const { data, isPending } = useQuery({
    queryKey: imageModelsKey,
    queryFn: fetchImageModels,
  })
  // In the order the changes were made, so the last one wins.
  const pendingChanges = useMutationState({
    filters: { mutationKey: imageModelsKey, status: "pending" },
    select: (mutation) => mutation.state.variables as CountChange,
  })
  return { models: data && pendingChanges.reduce(withCount, data), isPending }
}

/** Saves an image count, which `useImageModels` shows at once. */
export function useSaveImageCount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: imageModelsKey,
    // One at a time, so the server too ends up with the last count.
    scope: { id: "image-model-settings" },
    mutationFn: (change: CountChange) =>
      fetchApi<void>("/api/image-model-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      }),
    onSuccess: async (_, change) => {
      // A read still under way may answer with the count before this change.
      await queryClient.cancelQueries({ queryKey: imageModelsKey })
      queryClient.setQueryData<ImageModel[]>(
        imageModelsKey,
        (models) => models && withCount(models, change)
      )
    },
  })
}
