import {
  queryOptions,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { ApiError, fetchApi, fetchEvents, fetchFile } from "@/lib/api"
import { isBillingRefusal } from "@/provider-billing/api"
import type { Gender as GrammaticalGender } from "@/study/api"

/** A language voices are chosen for, by its code. */
export type Language = "de" | "hu"

/** Every language, in the order it is shown. */
export const languages: { value: Language; label: string }[] = [
  { value: "de", label: "German" },
  { value: "hu", label: "Hungarian" },
]

export type Gender = "male" | "female"

/** Every gender, in the order it is offered. */
export const genders: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
]

/** One of the learner's voices. */
export type Voice = {
  id: number
  language: Language
  name: string
  /** ElevenLabs' own word, such as "premade"; `null` for a voice without one or no longer offered. */
  category: string | null
  /** The name to show for its voice model. */
  model: string
  /** `null` until the learner chooses one; the voice is not used before. */
  gender: Gender | null
  isEnabled: boolean
}

/** Whose voice it is, and which voices a model can read with. */
type VoiceProvider = "elevenlabs" | "google"

/** A voice that can be added: of the learner's ElevenLabs account or a Gemini voice. */
export type OfferedVoice = {
  /** Its identifier at its provider. */
  voiceId: string
  name: string
  /** ElevenLabs' own word, such as "premade"; `null` for a voice without one. */
  category: string | null
  /** Those of the languages it speaks, at least one. */
  languages: Language[]
  provider: VoiceProvider
}

export type VoiceModel = {
  /** What identifies it, such as "eleven_v4". */
  name: string
  /** The name to show. */
  label: string
  /** Only this provider's voices can be read by it. */
  provider: VoiceProvider
}

/** What a voice can be added with. */
type Offer = {
  /** Never empty: the Gemini voices are always there. */
  voices: OfferedVoice[]
  /** The first of a provider is the default for its voices. */
  models: VoiceModel[]
}

/** What the preview shows of one of the learner's vocabulary cards. No text in it is blank. */
export type PreviewCard = {
  id: string
  /** The German word. */
  word: string
  gender: GrammaticalGender | null
  forms: string[]
  hungarian: string | null
  /** The chosen example's, as is its translation. */
  germanSentence: string | null
  hungarianSentence: string | null
}

/** A voice to add. */
export type NewVoice = {
  voiceId: string
  language: Language
  /** The name of an offered model of the voice's provider. */
  model: string
  gender: Gender
  /** Empty for a voice that goes by its name at its provider. */
  displayName: string
  isEnabled: boolean
}

/** Changes one part of the voice `id`, so it cannot overwrite the other with an outdated one. */
type VoiceChange = { id: number } & (
  { gender: Gender } | { isEnabled: boolean }
)

/** Names both the saved voices and the saving of changes. */
const voicesKey = ["voices"]

/** The learner's voices as the server has them, in the order they were added. */
export const savedVoices = queryOptions({
  queryKey: voicesKey,
  queryFn: () => fetchApi<Voice[]>("/api/voices"),
})

/** Saves one at a time, so the server too ends up with the last change. */
const savingScope = { id: "voices" }

function withChange(voices: Voice[], change: VoiceChange): Voice[] {
  return voices.map((voice) =>
    voice.id === change.id ? { ...voice, ...change } : voice
  )
}

/**
 * The learner's voices, in the order they were added, as last changed: changes
 * still being saved already show, and one that fails no longer does. `voices`
 * is `undefined` until they are loaded and when loading failed.
 */
export function useVoices() {
  const { data, isPending } = useQuery(savedVoices)
  // In the order the changes were made, so the last one wins.
  const pendingChanges = useMutationState({
    filters: { mutationKey: voicesKey, status: "pending" },
    select: (mutation) => mutation.state.variables as VoiceChange,
  })
  return { voices: data && pendingChanges.reduce(withChange, data), isPending }
}

/**
 * Those of the `voices` that may read cards in the language, in their order.
 * With a `speaker`, only the voices of that gender.
 */
export function voicesFor(
  voices: Voice[],
  language: Language,
  speaker: Gender | null = null
): Voice[] {
  return voices.filter(
    (voice) =>
      voice.language === language &&
      voice.isEnabled &&
      voice.gender !== null &&
      (speaker === null || voice.gender === speaker)
  )
}

/**
 * What the learner can choose from to add a voice. It is asked for once each
 * time it comes into use, so the choices stay the same while one is made.
 */
export function useOfferedVoices() {
  return useQuery({
    // Not below `voicesKey`, whose reads are cancelled when a voice changes.
    queryKey: ["offered-voices"],
    queryFn: () => fetchApi<Offer>("/api/voices/offered"),
    staleTime: Infinity,
    gcTime: 0,
  })
}

/**
 * The learner's cards to compare voices on, in the order they are shown. They
 * are asked for once each time the page is opened, so they stay the same while
 * voices are compared, and again with `loadAgain`. `cards` is `undefined`
 * while they are loading and when loading failed, also again.
 */
export function usePreviewCards() {
  const { data, isFetching, isError, refetch } = useQuery({
    // Not below `voicesKey`, whose reads are cancelled when a voice changes.
    queryKey: ["preview-cards"],
    queryFn: () => fetchApi<PreviewCard[]>("/api/voices/preview-cards"),
    staleTime: Infinity,
    gcTime: 0,
  })
  return {
    // The query keeps the cards it had before, which are outdated by then.
    cards: isFetching || isError ? undefined : data,
    isLoading: isFetching,
    loadAgain: () => void refetch(),
  }
}

/**
 * Has the learner's voice `voiceId` read `text`, in its language and with its
 * model, and returns the sound file. A word is pronounced as in the sentence
 * `context`, which is not heard, if the model can do so. Every call is paid
 * for, also when `signal` gives it up.
 */
export async function makeSpeech(
  voiceId: number,
  text: string,
  { context, signal }: { context?: string | null; signal?: AbortSignal } = {}
): Promise<ArrayBuffer> {
  const file = await fetchFile(`/api/voices/${voiceId}/speech`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, context }),
    signal,
  })
  if (!file) throw new Error("Audio generation failed")
  return file.arrayBuffer()
}

/** A text of a card for the learner's voice `voiceId` to read, as `makeSpeech` does. */
export type CardText = {
  voiceId: number
  text: string
  context: string | null
}

/** How many of a card's texts are being read, and how many are not started yet. */
export type ReadingProgress = { reading: number; unstarted: number }

/** What the server tells about a card's texts; the last event is how it ended. */
type ReadingEvent =
  | ({ type: "progress" } & ReadingProgress)
  /** The text at `index` was read; `audio` is the sound file in Base64. */
  | { type: "read"; index: number; audio: string }
  | { type: "completed" }
  /** What an ordinary answer would have told. */
  | { type: "failed"; status: number; reason: string }

/**
 * Has all `texts` of a card read, each as soon as the limits allow, and returns
 * their sound files in the same order. `onProgress` is called whenever a text is
 * started, has ended or is given up, and `onRead` with each text that was read.
 * Once a text cannot be read, no further one is started. It fails when none is
 * being read any more, as a request does. Giving up with `signal` ends the
 * waiting, but texts being read are paid for.
 */
export async function readTexts(
  texts: CardText[],
  {
    signal,
    onProgress,
    onRead,
  }: {
    signal: AbortSignal
    onProgress: (progress: ReadingProgress) => void
    onRead: (text: CardText) => void
  }
): Promise<ArrayBuffer[]> {
  const files = new Array<ArrayBuffer>(texts.length)
  const events = fetchEvents<ReadingEvent>("/api/voices/readings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ texts }),
    signal,
  })
  for await (const event of events) {
    switch (event.type) {
      case "progress":
        onProgress({ reading: event.reading, unstarted: event.unstarted })
        break
      case "read":
        files[event.index] = fromBase64(event.audio)
        onRead(texts[event.index])
        break
      case "completed":
        return files
      case "failed":
        throw new ApiError(event.status, event.reason, null)
    }
  }
  throw new Error("The connection was lost")
}

function fromBase64(text: string): ArrayBuffer {
  return Uint8Array.from(atob(text), (character) => character.charCodeAt(0))
    .buffer
}

/**
 * The one of the `failures` to read texts whose reason the learner is told in any
 * case: a billing refusal, else that the daily limit is reached. `undefined` when
 * there are only others.
 */
export function refusalToTell(failures: unknown[]): unknown {
  return failures.find(isBillingRefusal) ?? failures.find(isDailyLimitReached)
}

/** Whether a text was not read because the daily limit is reached. */
function isDailyLimitReached(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409
}

/** Applies what the server has just saved to the voices `useVoices` shows. */
async function updateSavedVoices(
  queryClient: QueryClient,
  update: (voices: Voice[]) => Voice[]
) {
  // A read still under way may answer with the voices as they were before.
  await queryClient.cancelQueries({ queryKey: voicesKey })
  queryClient.setQueryData<Voice[]>(
    voicesKey,
    (voices) => voices && update(voices)
  )
}

/** Adds a voice, after which `useVoices` has it too, as the last one. */
export function useAddVoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (voice: NewVoice) =>
      fetchApi<Voice>("/api/voices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(voice),
      }),
    onSuccess: (added) =>
      updateSavedVoices(queryClient, (voices) => [
        // A read that finished just before may already have it.
        ...voices.filter((voice) => voice.id !== added.id),
        added,
      ]),
  })
}

/** Saves a change of a voice, which `useVoices` shows at once. */
export function useChangeVoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: voicesKey,
    scope: savingScope,
    mutationFn: ({ id, ...change }: VoiceChange) =>
      fetchApi<void>(`/api/voices/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      }),
    onSuccess: (_, change) =>
      updateSavedVoices(queryClient, (voices) => withChange(voices, change)),
  })
}

/**
 * Deletes the voice `id` for good, after which `useVoices` no longer has it.
 * One that is already gone counts as deleted.
 */
export function useDeleteVoice() {
  const queryClient = useQueryClient()
  return useMutation({
    // After the changes still being saved, which may be of this voice.
    scope: savingScope,
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/voices/${id}`, { method: "DELETE" }),
    onSuccess: (_, id) =>
      updateSavedVoices(queryClient, (voices) =>
        voices.filter((voice) => voice.id !== id)
      ),
  })
}
