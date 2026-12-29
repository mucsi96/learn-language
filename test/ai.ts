// The AI providers' stand-in in the test pod (mock_ai/server.mjs): what the
// models answer, and what they were asked.
import type { Picture } from "./pictures.ts";
import { pod } from "./pod.ts";

/** Forgets every arranged answer and every request. A model without an arranged answer fails. */
export function resetAi(): Promise<void> {
  return post("reset");
}

/** Makes every chat model answer with these scene descriptions. */
export function answerScenes(scenes: string[]): Promise<void> {
  return post("control", { text: JSON.stringify({ scenes }) });
}

/** Makes the image model draw `picture`, by the provider's name for it, such as `gpt-image-2.6-flare`. */
export function drawPicture(model: string, picture: Picture): Promise<void> {
  return post("control", { pictures: { [model]: picture.png.toString("base64") } });
}

/** A request to a provider: the path under the mock, which starts with the provider's name, and the JSON sent. */
export type AiRequest = { path: string; body: Record<string, unknown> };

/** Every request the providers got with a valid key, in the order they came. */
export async function aiRequests(): Promise<AiRequest[]> {
  const response = await fetch(`${pod.aiUrl}/requests`);
  if (!response.ok) throw new Error(`Mock AI requests failed: ${response.status}`);
  return (await response.json()) as AiRequest[];
}

/** Posts `settings` to the mock's control endpoint `/<endpoint>`. */
async function post(endpoint: string, settings: unknown = {}): Promise<void> {
  const response = await fetch(`${pod.aiUrl}/${endpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(settings),
  });
  if (!response.ok) throw new Error(`Mock AI ${endpoint} failed: ${response.status}`);
}
