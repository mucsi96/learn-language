// The voice routes' own checks: learners without the needed permission.
import { expect, test } from "vitest";
import { offerVoices } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createVoices, rememberedVoices, type VoiceRow } from "../db.ts";
import { pod } from "../pod.ts";
import { accountVoices, testVoiceDe } from "../voices.ts";

const voicesUrl = `${pod.baseUrl}/api/voices`;

/** The headers of a request the app sends from its own site, signed in with `token`. */
function fromApp(token: string): Record<string, string> {
  return {
    authorization: `Bearer ${token}`,
    "sec-fetch-site": "same-origin",
    "sec-fetch-mode": "cors",
    "sec-fetch-dest": "empty",
    origin: pod.baseUrl,
  };
}

/** Asks for the learner's voices and for those offered, signed in with `token`. */
function readVoices(token: string): Promise<Response[]> {
  return Promise.all([voicesUrl, `${voicesUrl}/offered`].map((url) => fetch(url, { headers: fromApp(token) })));
}

test("refuses learners without permission to create decks", async () => {
  await offerVoices(accountVoices);
  const stored: VoiceRow = {
    voiceId: testVoiceDe.id,
    language: "de",
    model: "eleven_v4",
    displayName: null,
    gender: "male",
    isEnabled: true,
  };
  await createVoices([stored]);

  for (const response of await readVoices(await getReaderAccessToken())) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await rememberedVoices()).toEqual([stored]);

  // With the permission, the same requests are answered.
  const [voices, offered] = await readVoices(await getAccessToken());
  expect(voices.status).toBe(200);
  expect(await voices.json()).toEqual([
    {
      id: 1,
      language: "de",
      name: "Test Voice DE",
      category: "premade",
      model: "Eleven v4",
      gender: "male",
      isEnabled: true,
    },
  ]);
  expect(offered.status).toBe(200);
  expect(await offered.json()).toEqual({
    voices: [
      { voiceId: "test-voice-de", name: "Test Voice DE", category: "premade", languages: ["de"] },
      { voiceId: "test-voice-hu", name: "Test Voice HU", category: "cloned", languages: ["hu"] },
      { voiceId: "multilingual-voice", name: "Multilingual Voice", category: "premade", languages: ["de", "hu"] },
      { voiceId: "label-voice", name: "Label Voice", category: "professional", languages: ["de"] },
    ],
    models: [
      { name: "eleven_v4", label: "Eleven v4" },
      { name: "eleven_v3", label: "Eleven v3" },
      { name: "eleven_turbo_v2_5", label: "Eleven Turbo v2.5" },
    ],
  });
});
