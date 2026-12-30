// Looks up words as the dictionary plugin of an e-reader does, and arranges what the model explains.
import { answerText } from "./ai.ts";
import { pod } from "./pod.ts";

export const dictionaryUrl = `${pod.baseUrl}/api/dictionary`;

/** What the plugin sends about a highlighted word. */
export type LookupFields = {
  bookTitle?: string;
  author?: string;
  /** `en` or `hu`. */
  targetLanguage?: string;
  sentence?: string;
  highlightedWord?: string;
};

/**
 * Looks up a word with the API token `token`, or without any token. Nothing else is sent: neither a sign-in nor
 * the headers only a browser adds. The e-reader gives up waiting when `signal` says so.
 */
export function lookUp({
  token,
  signal,
  ...fields
}: LookupFields & { token?: string; signal?: AbortSignal }): Promise<Response> {
  return fetch(dictionaryUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token !== undefined && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(fields),
    signal,
  });
}

/** A model's explanation of the word with the dictionary form `baseForm`. */
export type ModelExplanation = {
  baseForm: string;
  translation: string;
  example: string;
  exampleTranslation: string;
  forms?: string[];
};

/** Makes every chat model answer a lookup with this explanation. */
export function answerLookup({ forms = [], ...texts }: ModelExplanation): Promise<void> {
  return answerText(JSON.stringify({ ...texts, forms }));
}
