import { useMutation, useMutationState } from "@tanstack/react-query"
import { useId, useRef } from "react"
import { isBillingRefusal } from "@/provider-billing/api"
import { makeSpeech } from "./api"

/** A text to have read; a word is pronounced as in the sentence `context`. */
export type SpokenText = { text: string; context?: string | null }

/**
 * What the voices have read or are reading, by voice and text. That is enough
 * to tell sounds apart: a voice never changes its language or model.
 */
type MadeSpeech = Map<string, Promise<ArrayBuffer>>

type Order = { voiceId: number; texts: SpokenText[] }

/**
 * Has voices read texts. `make` returns the sound files of all `texts`, in
 * their order. A text a voice has read already, or is still reading, is not
 * asked for again as long as the component using it is mounted. A failure is
 * reported once for each call, as of every request. `making` holds the voices
 * that texts are being read by.
 */
export function useMadeSpeech() {
  const madeRef = useRef<MadeSpeech>(new Map())
  const mutationKey = ["made-speech", useId()]
  // One request for all texts, so that a failure is reported once.
  const { mutateAsync } = useMutation({
    mutationKey,
    mutationFn: (order: Order) => filesOf(madeRef.current, order),
  })
  const making = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: (mutation) => (mutation.state.variables as Order).voiceId,
  })

  function make(voiceId: number, texts: SpokenText[]): Promise<ArrayBuffer[]> {
    return mutateAsync({ voiceId, texts })
  }

  return { make, making }
}

/**
 * Has the voice read all `texts` at the same time, but for those in `made`. It
 * fails once all are settled, with a billing refusal before any other failure.
 */
async function filesOf(
  made: MadeSpeech,
  { voiceId, texts }: Order
): Promise<ArrayBuffer[]> {
  const files = texts.map(({ text, context }) => {
    const key = `${voiceId}: ${text}`
    const known = made.get(key)
    if (known) return known
    const file = makeSpeech(voiceId, text, { context })
    made.set(key, file)
    // A failed one is asked for again the next time.
    file.catch(() => made.delete(key))
    return file
  })
  const billingRefusal = (await Promise.allSettled(files)).find(
    (outcome) =>
      outcome.status === "rejected" && isBillingRefusal(outcome.reason)
  )
  if (billingRefusal?.status === "rejected") throw billingRefusal.reason
  return Promise.all(files)
}
