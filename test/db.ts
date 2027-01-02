// Node only: direct access to the test pod's PostgreSQL, for arranging and
// resetting state.
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
import { resetAi } from "./ai.ts";
import { anna, type User } from "./auth.ts";
import { pod } from "./pod.ts";
import { resetStoryStorage } from "./story-storage.ts";
import { wav } from "./wav.ts";

const pool = new pg.Pool({
  host: "localhost",
  port: pod.dbPort,
  database: "test",
  user: "postgres",
  password: "postgres",
});

/**
 * Empties every app table, keeping Diesel's migration table, and resets the stand-ins of the AI providers and the
 * story storage. Pictures are not limited per minute then: those of earlier tests would count towards the limit of a product just set up.
 */
export async function resetState(): Promise<void> {
  await resetAi();
  await resetStoryStorage();
  const { rows } = await pool.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'learn_language'
       AND table_name <> '__diesel_schema_migrations'`,
  );
  if (rows.length > 0) {
    const tables = rows.map(({ table_name }) => `learn_language."${table_name}"`).join(", ");
    await pool.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
  }
  await setImageLimits({ perMinute: 0 });
}

/** A source as the tests arrange it: by default a JSON source with simple cards and limited to 50 cards and 50 new cards a day. */
export type SourceRow = {
  id: string;
  name: string;
  /** `null` stores none. */
  languageLevel: string | null;
  /**
   * `JSON` (the default), `EBOOK_DICTIONARY` for the source of a book, `WORD_TRIAGE`, or `AUDIO_COLLECTION`; `null`
   * stores none.
   */
  sourceType?: string | null;
  /** Its card types as stored, comma-separated in the remembered order; `SIMPLE` by default. */
  cardTypes?: string;
  cardLimit?: number | null;
  newCardLimit?: number | null;
  /** `HUNGARIAN` (the default) or `ENGLISH`. */
  aiLanguage?: string;
  /** Off by default. */
  typingPractice?: boolean;
  /** None by default. */
  learningPartnerId?: number | null;
  /** `DIRECT` (the default) to study new cards at once, or `TABLE` to preview them first. */
  newCardIntroduction?: string;
  /** The source group it belongs to; none by default. */
  groupId?: string | null;
  /** The folder of an audio collection, ending with "/"; none by default. */
  collectionPath?: string | null;
};

/** Adds a source, by default a JSON source with simple cards and the study settings of a new source. */
export async function createSource({
  id,
  name,
  languageLevel,
  sourceType = "JSON",
  cardTypes = "SIMPLE",
  cardLimit = 50,
  newCardLimit = 50,
  aiLanguage = "HUNGARIAN",
  typingPractice = false,
  learningPartnerId = null,
  newCardIntroduction = "DIRECT",
  groupId = null,
  collectionPath = null,
}: SourceRow): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.sources
       (id, name, source_type, card_types, language_level, typing_practice,
        card_limit, new_card_limit, new_card_introduction, ai_language, learning_partner_id,
        group_id, collection_path)
     VALUES ($1, $2, $12, $3, $4, $7, $5, $6, $10, $8, $9, $11, $13)`,
    [
      id,
      name,
      cardTypes,
      languageLevel,
      cardLimit,
      newCardLimit,
      typingPractice,
      aiLanguage,
      learningPartnerId,
      newCardIntroduction,
      groupId,
      sourceType,
      collectionPath,
    ],
  );
}

/** Adds the source of a book as its first lookup on an e-reader does: vocabulary at level A2, without limits. */
export async function createBookSource({ id, name }: Pick<SourceRow, "id" | "name">): Promise<void> {
  await createSource({
    id,
    name,
    languageLevel: "A2",
    sourceType: "EBOOK_DICTIONARY",
    cardTypes: "VOCABULARY",
    cardLimit: null,
    newCardLimit: null,
  });
}

/** Adds a learning partner named `name`. Its identifier. */
export async function createLearningPartner(name: string): Promise<number> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO learn_language.learning_partners (name) VALUES ($1) RETURNING id`,
    [name],
  );
  return rows[0].id;
}

/** Every learning partner the product remembers, in the order they were added. */
export async function learningPartners(): Promise<{ id: number; name: string }[]> {
  const { rows } = await pool.query<{ id: number; name: string }>(
    `SELECT id, name FROM learn_language.learning_partners ORDER BY id`,
  );
  return rows;
}

/** A named group of related sources, with its readable identifier. */
export type SourceGroupRow = { id: string; name: string };

/** Adds a source group. */
export async function createSourceGroup({ id, name }: SourceGroupRow): Promise<void> {
  await pool.query(`INSERT INTO learn_language.source_groups (id, name) VALUES ($1, $2)`, [id, name]);
}

/** Every source group the product remembers, in ascending order of identifier. */
export async function sourceGroups(): Promise<SourceGroupRow[]> {
  const { rows } = await pool.query<SourceGroupRow>(
    `SELECT id, name FROM learn_language.source_groups ORDER BY id COLLATE "C"`,
  );
  return rows;
}

/** Adds a grammar topic. Its identifier. */
export async function createGrammarTopic(name: string): Promise<number> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO learn_language.grammar_topics (name) VALUES ($1) RETURNING id`,
    [name],
  );
  return rows[0].id;
}

/** The name of every grammar topic the product remembers, in the order they were added. */
export async function grammarTopics(): Promise<string[]> {
  const { rows } = await pool.query<{ name: string }>(
    `SELECT name FROM learn_language.grammar_topics ORDER BY id`,
  );
  return rows.map(({ name }) => name);
}

/** A German word the learner already knows, in lowercase, with its Hungarian translation if it has one. */
export type KnownWordRow = { word: string; hungarianTranslation: string | null };

/** Adds known words, by default without a translation. Their identifiers, in the given order. */
export async function createKnownWords(
  words: { word: string; hungarianTranslation?: string }[],
): Promise<number[]> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO learn_language.known_words (word, hungarian_translation)
     SELECT * FROM unnest($1::text[], $2::text[]) RETURNING id`,
    [words.map(({ word }) => word), words.map(({ hungarianTranslation }) => hungarianTranslation ?? null)],
  );
  return rows.map(({ id }) => id);
}

/** Every known word the product remembers, in ascending order of the word. */
export async function knownWords(): Promise<KnownWordRow[]> {
  const { rows } = await pool.query<KnownWordRow>(
    `SELECT word, hungarian_translation AS "hungarianTranslation"
     FROM learn_language.known_words ORDER BY word COLLATE "C"`,
  );
  return rows;
}

/** Forgets the known word `word`, as when the learner deletes it in another tab. */
export async function deleteKnownWord(word: string): Promise<void> {
  await pool.query(`DELETE FROM learn_language.known_words WHERE word = $1`, [word]);
}

/** A chat model enabled for an AI task, as stored: `gpt-5.6-sol` for `TRANSLATION`, for example. */
export type EnabledModel = { model: string; task: string };

/** Makes the product remember each model as enabled for its task, and as its primary model if `primary`. */
export async function enableModels(
  choices: (EnabledModel & { primary?: boolean })[],
): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.chat_model_settings (model_name, operation_type, is_enabled, is_primary)
     SELECT model, task, true, is_primary
     FROM unnest($1::text[], $2::text[], $3::boolean[]) AS t(model, task, is_primary)`,
    [
      choices.map(({ model }) => model),
      choices.map(({ task }) => task),
      choices.map(({ primary = false }) => primary),
    ],
  );
}

/**
 * Makes the product remember `model` as the only enabled and primary one of every AI task, or as only enabled for the
 * task `notPrimaryFor`.
 */
export const enableForEveryTask = (model: string, notPrimaryFor?: string) =>
  enableModels(
    [
      "TRANSLATION",
      "EXTRACTION",
      "CLASSIFICATION",
      "DUPLICATE_DETECTION",
      "IMAGE_DESCRIPTION",
      "EXPLANATION",
      "ANSWER_CHECK",
      "LESSON_DESCRIPTION",
      "CARD_GENERATION",
    ].map((task) => ({ model, task, primary: task !== notPrimaryFor })),
  );

/** Forgets the models enabled for every task. */
export async function disableModels(): Promise<void> {
  await pool.query("DELETE FROM learn_language.chat_model_settings");
}

/** Every model the product remembers as enabled for a task, in ascending order of model, then task. */
export async function enabledModels(): Promise<EnabledModel[]> {
  const { rows } = await pool.query<EnabledModel>(
    `SELECT model_name AS model, operation_type AS task FROM learn_language.chat_model_settings
     WHERE is_enabled ORDER BY model_name COLLATE "C", operation_type COLLATE "C"`,
  );
  return rows;
}

/** Every model the product remembers as primary for a task, in the order of `enabledModels`. */
export async function primaryModels(): Promise<EnabledModel[]> {
  const { rows } = await pool.query<EnabledModel>(
    `SELECT model_name AS model, operation_type AS task FROM learn_language.chat_model_settings
     WHERE is_primary ORDER BY model_name COLLATE "C", operation_type COLLATE "C"`,
  );
  return rows;
}

/** The version Diesel records for the migration `add_starting_chat_model_settings`. */
const startingModelChoicesVersion = "202612282134000000";

/**
 * Makes the product forget that it has given its starting model choices, so the
 * next start of the server sets it up with them as if for the first time.
 */
export async function forgetStartingModelChoices(): Promise<void> {
  await forgetMigration(startingModelChoicesVersion);
}

/** Makes the next start of the server run the migration that Diesel records as `version` again. */
async function forgetMigration(version: string): Promise<void> {
  await pool.query(`DELETE FROM learn_language.__diesel_schema_migrations WHERE version = $1`, [version]);
}

/** How many images an image model makes per example, by its full name, such as `gpt-image-2.6-sunburst-medium`. */
export type ImageCount = { model: string; count: number };

/** Makes the product remember the image count of each model. */
export async function setImageCounts(counts: ImageCount[]): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.image_model_settings (model_name, image_count)
     SELECT * FROM unnest($1::text[], $2::int[])
     ON CONFLICT (model_name) DO UPDATE SET image_count = excluded.image_count`,
    [counts.map(({ model }) => model), counts.map(({ count }) => count)],
  );
}

/** Every image count the product remembers, in ascending order of model. */
export async function imageCounts(): Promise<ImageCount[]> {
  const { rows } = await pool.query<ImageCount>(
    `SELECT model_name AS model, image_count AS count FROM learn_language.image_model_settings
     ORDER BY model_name COLLATE "C"`,
  );
  return rows;
}

/** The version Diesel records for the migration `create_image_model_settings`. */
const imageCountSetupVersion = "202612290109180000";

/**
 * Makes the product forget that it has been set up to remember image counts, so
 * the next start of the server sets that up again on the counts stored by then.
 */
export async function forgetImageCountSetup(): Promise<void> {
  await forgetMigration(imageCountSetupVersion);
}

/** How many pictures or texts the product may ask AI providers for in a minute, have made at the same time, and make in a day; 0 for no limit. */
export type Limits = { perMinute: number; maxConcurrent: number; daily: number };

/** Makes the product remember the given limits on pictures; the others stay as they are. */
export async function setImageLimits(limits: Partial<Limits>): Promise<void> {
  await setLimits("image", limits);
}

/** Makes the product remember the given limits on texts read aloud; the others stay as they are. */
export async function setAudioLimits(limits: Partial<Limits>): Promise<void> {
  await setLimits("audio", limits);
}

async function setLimits(kind: "image" | "audio", { perMinute, maxConcurrent, daily }: Partial<Limits>): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.rate_limit_settings (key, value)
     SELECT $1 || name, value FROM (VALUES
       ('-per-minute', $2::int), ('-max-concurrent', $3::int), ('-daily-limit', $4::int)) AS t (name, value)
     WHERE value IS NOT NULL
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    [kind, perMinute, maxConcurrent, daily],
  );
}

/** Every limit the product remembers, by the name it is stored under, such as `image-per-minute`. */
export async function storedLimits(): Promise<Record<string, number>> {
  const { rows } = await pool.query<{ key: string; value: number }>(
    `SELECT key, value FROM learn_language.rate_limit_settings`,
  );
  return Object.fromEntries(rows.map(({ key, value }) => [key, value]));
}

/** Makes the product remember no limits, as if none was ever set. */
export async function forgetLimits(): Promise<void> {
  await pool.query(`DELETE FROM learn_language.rate_limit_settings`);
}

/** The version Diesel records for the migration `create_rate_limit_settings`. */
const limitSetupVersion = "202612301252360000";

/**
 * Makes the product forget that it has been set up to remember limits, so the
 * next start of the server sets that up again on the limits stored by then.
 */
export async function forgetLimitSetup(): Promise<void> {
  await forgetMigration(limitSetupVersion);
}

/** A voice chosen to read cards aloud, as stored. */
export type VoiceRow = {
  /** Its identifier at ElevenLabs. */
  voiceId: string;
  /** `de` or `hu`. */
  language: string;
  /** ElevenLabs' name of the voice model, such as `eleven_v3`. */
  model: string;
  displayName: string | null;
  /** `male`, `female` or, when the learner has yet to choose, `null`. */
  gender: string | null;
  isEnabled: boolean;
};

/** The version Diesel records for the migration `create_voice_configurations`. */
const voiceSetupVersion = "202612290409000000";

/**
 * Makes the product forget that it has been set up to remember voices, so the
 * next start of the server sets that up again on the voices stored by then.
 */
export async function forgetVoiceSetup(): Promise<void> {
  await forgetMigration(voiceSetupVersion);
}

/**
 * Makes the product remember voices, added in the given order: by default German, male and enabled ones
 * of the model `eleven_v3`, without a display name.
 */
export async function createVoices(voices: (Pick<VoiceRow, "voiceId"> & Partial<VoiceRow>)[]): Promise<void> {
  for (const voice of voices) {
    const { voiceId, language, model, displayName, gender, isEnabled }: VoiceRow = {
      language: "de",
      model: "eleven_v3",
      displayName: null,
      gender: "male",
      isEnabled: true,
      ...voice,
    };
    await pool.query(
      `INSERT INTO learn_language.voice_configurations
         (voice_id, language, model, display_name, gender, is_enabled)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [voiceId, language, model, displayName, gender, isEnabled],
    );
  }
}

/** Every voice the product remembers, in the order they were added. */
export async function rememberedVoices(): Promise<VoiceRow[]> {
  const { rows } = await pool.query<VoiceRow>(
    `SELECT voice_id AS "voiceId", language, model, display_name AS "displayName", gender,
            is_enabled AS "isEnabled"
     FROM learn_language.voice_configurations ORDER BY id`,
  );
  return rows;
}

/** The voices the product may use to make audio: those that are enabled and have a gender. */
export async function voicesForAudio(): Promise<VoiceRow[]> {
  return (await rememberedVoices()).filter(({ isEnabled, gender }) => isEnabled && gender !== null);
}

/** An AI call as the tests arrange it: by default a chat call for `TRANSLATION`, made just now. */
export type CallRow = {
  model: string;
  /** `CHAT` (the default), `IMAGE` or `AUDIO`. */
  type?: string;
  /** What it was made for, as stored; `TRANSLATION` by default. */
  task?: string;
  /** The amounts used, the cost in US dollars and the duration; each not known by default. */
  inputTokens?: number;
  outputTokens?: number;
  inputCharacters?: number;
  imageCount?: number;
  costUsd?: number;
  processingTimeMs?: number;
  /** The request it answered, any text; calls with the same one answered it together. Not known by default. */
  request?: string;
  /** What the model answered; nothing by default. */
  response?: string;
  /** How the learner rated it, from 1 to 5; not rated by default. */
  rating?: number;
  /** When it was made; just now by default, a millisecond after the call before it in the list. */
  createdAt?: Date;
};

/** Makes the product remember AI calls, made in the given order. */
export async function rememberCalls(calls: CallRow[]): Promise<void> {
  const now = Date.now();
  const rows = calls.map((call, index) => ({
    type: "CHAT",
    task: "TRANSLATION",
    createdAt: new Date(now - (calls.length - 1 - index)),
    ...call,
    position: index,
  }));
  // The column holds UTC without a time zone.
  await pool.query(
    `INSERT INTO learn_language.model_usage_logs
       (model_name, model_type, operation_type, input_tokens, output_tokens, input_characters,
        image_count, cost_usd, processing_time_ms, operation_id, response_content, rating, created_at)
     SELECT model, type, task, "inputTokens", "outputTokens", "inputCharacters", "imageCount",
            "costUsd", "processingTimeMs", request, response, rating, "createdAt" AT TIME ZONE 'UTC'
     FROM jsonb_to_recordset($1::jsonb) AS t(
       position int, model text, type text, task text, "inputTokens" bigint, "outputTokens" bigint,
       "inputCharacters" bigint, "imageCount" int, "costUsd" numeric, "processingTimeMs" bigint,
       request text, response text, rating int, "createdAt" timestamptz)
     ORDER BY position`,
    [JSON.stringify(rows)],
  );
}

/** Makes the product remember `count` pictures made just now. */
export async function rememberPictures(count: number): Promise<void> {
  const picture = { model: "gpt-image-2.6-flare-medium", type: "IMAGE", task: "IMAGE_GENERATION", imageCount: 1 };
  await rememberCalls(Array(count).fill(picture));
}

/** Makes the product remember `count` texts read just now. */
export async function rememberAudioCalls(count: number): Promise<void> {
  const reading = { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION", inputCharacters: 4 };
  await rememberCalls(Array(count).fill(reading));
}

/** An AI call the product remembers. */
export type StoredCall = { model: string; type: string; task: string };

/** Every AI call the product remembers, in the order they were remembered. */
export async function rememberedCalls(): Promise<StoredCall[]> {
  const { rows } = await pool.query<StoredCall>(
    `SELECT model_name AS model, model_type AS type, operation_type AS task
     FROM learn_language.model_usage_logs ORDER BY id`,
  );
  return rows;
}

/** When each remembered picture was asked for, in that order. */
export const imageCallTimes = (): Promise<Date[]> => callTimes("IMAGE");

/** When each remembered text was asked to be read or transcribed, in that order. */
export const audioCallTimes = (): Promise<Date[]> => callTimes("AUDIO");

async function callTimes(type: string): Promise<Date[]> {
  // The column holds UTC without a time zone.
  const { rows } = await pool.query<{ madeAt: Date }>(
    `SELECT created_at AT TIME ZONE 'UTC' AS "madeAt" FROM learn_language.model_usage_logs
     WHERE model_type = $1 ORDER BY created_at`,
    [type],
  );
  return rows.map(({ madeAt }) => madeAt);
}

/** Runs `action` while no AI call of `type`, such as `AUDIO`, can be remembered. */
export async function whileCallsCannotBeLogged(type: string, action: () => Promise<void>): Promise<void> {
  await pool.query(
    `ALTER TABLE learn_language.model_usage_logs
     ADD CONSTRAINT calls_refused_by_test CHECK (model_type <> ${pg.escapeLiteral(type)})`,
  );
  try {
    await action();
  } finally {
    await pool.query("ALTER TABLE learn_language.model_usage_logs DROP CONSTRAINT calls_refused_by_test");
  }
}

/** Which remembered AI call has which rating; `null` when it is not rated. */
export type StoredRating = { id: number; model: string; rating: number | null };

/** The rating of every AI call the product remembers, in the order they were remembered. */
export async function rememberedRatings(): Promise<StoredRating[]> {
  const { rows } = await pool.query<StoredRating>(
    "SELECT id, model_name AS model, rating FROM learn_language.model_usage_logs ORDER BY id",
  );
  return rows;
}

/** A remembered AI call with what it used, its cost in US dollars and what a chat model answered. */
export type StoredUsage = StoredCall & {
  imageCount: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  inputCharacters: number | null;
  costUsd: number | null;
  response: string | null;
};

/** What every remembered AI call used, in ascending order of type, then model. */
export async function rememberedUsage(): Promise<StoredUsage[]> {
  const { rows } = await pool.query<StoredUsage>(
    `SELECT model_name AS model, model_type AS type, operation_type AS task,
            image_count AS "imageCount", input_tokens::int AS "inputTokens",
            output_tokens::int AS "outputTokens", input_characters::int AS "inputCharacters",
            cost_usd::float8 AS "costUsd", response_content AS response
     FROM learn_language.model_usage_logs
     ORDER BY model_type COLLATE "C", model_name COLLATE "C", id`,
  );
  return rows;
}

/** An API token as the tests arrange it. */
export type ApiTokenRow = {
  name: string;
  /** `DICTIONARY` or `KNOWN_CARDS_EXPORT`. */
  scope: string;
  /** When it was generated; now by default. */
  createdAt?: Date;
  /** The token a tool sends. By default no tool can use it: a placeholder that cannot be decrypted is stored. */
  token?: string;
};

/** Adds an API token. Its identifier. */
export async function createApiToken({
  name,
  scope,
  createdAt = new Date(),
  token,
}: ApiTokenRow): Promise<number> {
  // The column holds UTC without a time zone.
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO learn_language.api_tokens (name, scope, created_at, encrypted_token)
     VALUES ($1, $2, $3::timestamptz AT TIME ZONE 'UTC', $4) RETURNING id`,
    [name, scope, createdAt, token === undefined ? "placeholder" : encryptApiToken(token)],
  );
  return rows[0].id;
}

/** What the product remembers about an API token. */
export type StoredApiToken = { name: string; scope: string; createdAt: Date; encryptedToken: string };

/** Every API token the product remembers, in the order they were generated. */
export async function apiTokens(): Promise<StoredApiToken[]> {
  const { rows } = await pool.query<StoredApiToken>(
    `SELECT name, scope, created_at AT TIME ZONE 'UTC' AS "createdAt",
            encrypted_token AS "encryptedToken"
     FROM learn_language.api_tokens ORDER BY id`,
  );
  return rows;
}

/** The server's key: the SHA-256 hash of `TOKEN_ENCRYPTION_KEY` in `test-pod.yaml`. */
const tokenEncryptionKey = createHash("sha256").update("test-token-encryption-key").digest();

/** `token` as the server stores it: the counterpart of `decryptApiToken`. */
function encryptApiToken(token: string): string {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", tokenEncryptionKey, nonce);
  return Buffer.concat([nonce, cipher.update(token, "utf8"), cipher.final(), cipher.getAuthTag()]).toString("base64");
}

/**
 * The API token inside a stored `encryptedToken`: the Base64 of a 12-byte
 * nonce, the AES-256-GCM ciphertext and its 16-byte tag. It throws when the
 * value was not encrypted with the server's key.
 */
export function decryptApiToken(encryptedToken: string): string {
  const stored = Buffer.from(encryptedToken, "base64");
  const decipher = createDecipheriv("aes-256-gcm", tokenEncryptionKey, stored.subarray(0, 12), { authTagLength: 16 });
  decipher.setAuthTag(stored.subarray(-16));
  return decipher.update(stored.subarray(12, -16), undefined, "utf8") + decipher.final("utf8");
}

/** What the product remembers about a source. */
export type StoredSource = {
  id: string;
  name: string | null;
  sourceType: string | null;
  cardTypes: string;
  languageLevel: string | null;
  typingPractice: boolean;
  cardLimit: number | null;
  newCardLimit: number | null;
  newCardIntroduction: string;
  aiLanguage: string;
  learningPartnerId: number | null;
  groupId: string | null;
  /** The folder of an audio collection; none for other types. */
  collectionPath: string | null;
};

/** The source with the identifier `id`, or `undefined` when there is none. */
export async function getSource(id: string): Promise<StoredSource | undefined> {
  const { rows } = await pool.query<StoredSource>(
    `SELECT id, name, source_type AS "sourceType", card_types AS "cardTypes",
            language_level AS "languageLevel", typing_practice AS "typingPractice",
            card_limit AS "cardLimit", new_card_limit AS "newCardLimit",
            new_card_introduction AS "newCardIntroduction", ai_language AS "aiLanguage",
            learning_partner_id AS "learningPartnerId", group_id AS "groupId",
            collection_path AS "collectionPath"
     FROM learn_language.sources WHERE id = $1`,
    [id],
  );
  return rows[0];
}

/**
 * What the product remembers about a story: where it is, its title as last listed, and how far it is, which is
 * `unprepared`, `preparing`, `prepared` or `failed`.
 */
export type StoredStory = { collectionPath: string; folder: string; title: string; status: string };

/** A word found in a story, as it is remembered. */
export type StoryWord = {
  lemma: string;
  /** `NOUN`, `VERB`, `ADJECTIVE`, `ADVERB`, `EXPRESSION` or `OTHER`. */
  wordType: string;
  /** `null` for all but nouns. */
  article: string | null;
  forms: string[];
  sentences: string[];
  spellings: string[];
};

/** What was prepared for a story: its text without the title and, once it is prepared, the words found in it. */
export type StoryPreparation = { transcript: string; words?: StoryWord[] };

/**
 * Remembers a story as one that was listed before and is as far as `status` says, with what was prepared for it, if
 * anything, by the version `rulesVersion` of the rules for picking words: 1, the present one, or 0 for earlier rules.
 * Returns its identifier.
 */
export async function createStory({
  collectionPath,
  folder,
  title,
  status,
  preparation = null,
  rulesVersion = 1,
}: StoredStory & { preparation?: StoryPreparation | null; rulesVersion?: number }): Promise<string> {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO learn_language.content_items
       (id, collection_path, external_id, descriptor, status, preparation, rules_version)
     VALUES ($1, $2, $3, jsonb_build_object('title', $4::text), $5, $6, $7)`,
    [id, collectionPath, folder, title, status, preparation, rulesVersion],
  );
  return id;
}

/**
 * Ends the time in which only the one that prepares the story with the title `title` may do so, in place of waiting for
 * its end. Fails when nobody is preparing it.
 */
export async function endLease(title: string): Promise<void> {
  const { rowCount } = await pool.query(
    `UPDATE learn_language.content_items SET lease_until = now() - interval '1 second'
     WHERE descriptor->>'title' = $1 AND status = 'preparing'`,
    [title],
  );
  if (rowCount !== 1) throw new Error(`${title} is not being prepared`);
}

/** Every story the product remembers, by its collection's folder and its own. */
export async function storedStories(): Promise<StoredStory[]> {
  const { rows } = await pool.query<StoredStory>(
    `SELECT collection_path AS "collectionPath", external_id AS folder, descriptor->>'title' AS title, status
     FROM learn_language.content_items ORDER BY collection_path, external_id`,
  );
  return rows;
}

/** What was prepared for the one story with the title `title`; `null` until its text was read. */
export async function storedPreparation(title: string): Promise<StoryPreparation | null> {
  const { rows } = await pool.query<{ preparation: StoryPreparation | null }>(
    "SELECT preparation FROM learn_language.content_items WHERE descriptor->>'title' = $1",
    [title],
  );
  return rows[0].preparation;
}

/** The identifiers of every source, in ascending order. */
export async function sourceIds(): Promise<string[]> {
  const { rows } = await pool.query<{ id: string }>(
    `SELECT id FROM learn_language.sources ORDER BY id COLLATE "C"`,
  );
  return rows.map(({ id }) => id);
}

/**
 * A card as the tests arrange it: a simple card from page 0, by default new,
 * never studied and due now.
 */
export type CardRow = {
  id: string;
  sourceId: string;
  /** `DRAFT`, or `READY` for a card ready to study. */
  readiness: string;
  /** `SIMPLE`, `VOCABULARY`, `SPEECH` or `GRAMMAR`; `SIMPLE` by default. */
  type?: string;
  /** The page it came from; 0 by default. */
  sourcePageNumber?: number;
  /**
   * Its content as stored, for a card of any type; when given, the simple
   * card fields below are not used.
   */
  data?: unknown;
  frontText?: string;
  backText?: string;
  /** What the card is about; none by default. */
  topic?: string;
  /** The card's group; none by default. */
  category?: string;
  /** `NEW`, `LEARNING`, `REVIEW` or `RELEARNING`; `NEW` by default. */
  state?: string;
  /** How many times it was graded; 0 by default. */
  reps?: number;
  /** When it is next due; now by default. */
  due?: Date;
  /** When it was last graded; never (`null`) by default. */
  lastReview?: Date | null;
  /** Memory stability in days; 0 by default. */
  stability?: number;
  /** Difficulty from 1 to 10, or 0 for a new card; 0 by default. */
  difficulty?: number;
  /** How many times it was forgotten in review; 0 by default. */
  lapses?: number;
  /** Index of its current learning or relearning step; 0 by default. */
  learningSteps?: number;
  /** Days between its last two gradings; 0 by default. */
  elapsedDays?: number;
  /** Days it was last scheduled ahead; 0 by default. */
  scheduledDays?: number;
  /** Whether the learner marked it for a closer look; not by default. */
  flagged?: boolean;
};

/** Adds a card with the given schedule, by default a new simple card's, due now. */
export async function createCard({
  id,
  sourceId,
  readiness,
  type = "SIMPLE",
  sourcePageNumber = 0,
  data,
  frontText,
  backText,
  topic,
  category,
  state = "NEW",
  reps = 0,
  due = new Date(),
  lastReview = null,
  stability = 0,
  difficulty = 0,
  lapses = 0,
  learningSteps = 0,
  elapsedDays = 0,
  scheduledDays = 0,
  flagged = false,
}: CardRow): Promise<void> {
  // The columns hold UTC without a time zone.
  await pool.query(
    `INSERT INTO learn_language.cards
       (id, source_id, source_page_number, data, readiness, due, stability, difficulty,
        elapsed_days, scheduled_days, learning_steps, reps, lapses, state, last_review, type, flagged)
     VALUES ($1, $2, $15, $3, $4, $5::timestamptz AT TIME ZONE 'UTC', $6, $7, $8, $9, $10, $11, $12, $13,
             $14::timestamptz AT TIME ZONE 'UTC', $16, $17)`,
    [
      id,
      sourceId,
      JSON.stringify(data ?? { frontText, backText, topic, category }),
      readiness,
      due,
      stability,
      difficulty,
      elapsedDays,
      scheduledDays,
      learningSteps,
      reps,
      lapses,
      state,
      lastReview,
      sourcePageNumber,
      type,
      flagged,
    ],
  );
}

/** What the product remembers about a card. */
export type StoredCard = {
  id: string;
  sourceId: string;
  sourcePageNumber: number;
  type: string;
  readiness: string;
  flagged: boolean;
  data: unknown;
  state: string;
  reps: number;
  lapses: number;
  lastReview: Date | null;
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
};

/** The card with the identifier `id`, or `undefined` when there is none. */
export async function getCard(id: string): Promise<StoredCard | undefined> {
  // The columns hold UTC without a time zone; reading them as UTC gives the
  // right moment whatever the test machine's time zone.
  const { rows } = await pool.query<StoredCard>(
    `SELECT id, source_id AS "sourceId", source_page_number AS "sourcePageNumber", type,
            readiness, flagged, data, state, reps, lapses,
            last_review AT TIME ZONE 'UTC' AS "lastReview", due AT TIME ZONE 'UTC' AS due,
            stability, difficulty, elapsed_days AS "elapsedDays",
            scheduled_days AS "scheduledDays", learning_steps AS "learningSteps"
     FROM learn_language.cards WHERE id = $1`,
    [id],
  );
  return rows[0];
}

/** What the product remembers about one grading of a card. */
export type StoredReviewLog = {
  /** 1 for Incorrect (Again), 3 for Correct (Good). */
  rating: number;
  /** When the card was graded. */
  review: Date;
  /** Milliseconds the learner took to reveal the answer, if known. */
  reviewDuration: number | null;
  /** The card's schedule after the grading. */
  state: string;
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number | null;
  learningPartnerId: number | null;
};

/** A grading of a card as the tests arrange it: the card's schedule after it. */
export type ReviewLogRow = {
  cardId: string;
  /** 1 for Incorrect (Again), 3 for Correct (Good). */
  rating: number;
  /** When the card was graded. */
  review: Date;
  state: string;
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  /** None (`null`) by default. */
  learningSteps?: number | null;
  /** The partner who answered; the learner (`null`) by default. */
  learningPartnerId?: number | null;
  /** How many milliseconds the answer took to reveal; not remembered (`null`) by default. */
  reviewDuration?: number | null;
};

/** Records one grading of the card `cardId`. */
export async function createReviewLog({
  cardId,
  rating,
  review,
  state,
  due,
  stability,
  difficulty,
  elapsedDays,
  scheduledDays,
  learningSteps = null,
  learningPartnerId = null,
  reviewDuration = null,
}: ReviewLogRow): Promise<void> {
  // The columns hold UTC without a time zone.
  await pool.query(
    `INSERT INTO learn_language.review_logs
       (card_id, rating, review, state, due, stability, difficulty, elapsed_days,
        scheduled_days, learning_steps, learning_partner_id, review_duration)
     VALUES ($1, $2, $3::timestamptz AT TIME ZONE 'UTC', $4, $5::timestamptz AT TIME ZONE 'UTC',
             $6, $7, $8, $9, $10, $11, $12)`,
    [
      cardId,
      rating,
      review,
      state,
      due,
      stability,
      difficulty,
      elapsedDays,
      scheduledDays,
      learningSteps,
      learningPartnerId,
      reviewDuration,
    ],
  );
}

/** Every grading of the card `cardId`, earliest first. */
export async function getReviewLogs(cardId: string): Promise<StoredReviewLog[]> {
  // bigint would come back as a string; the durations fit a double exactly.
  const { rows } = await pool.query<StoredReviewLog>(
    `SELECT rating, review AT TIME ZONE 'UTC' AS review,
            review_duration::double precision AS "reviewDuration", state,
            due AT TIME ZONE 'UTC' AS due, stability, difficulty,
            elapsed_days AS "elapsedDays", scheduled_days AS "scheduledDays",
            learning_steps AS "learningSteps", learning_partner_id AS "learningPartnerId"
     FROM learn_language.review_logs WHERE card_id = $1 ORDER BY review, id`,
    [cardId],
  );
  return rows;
}

/**
 * A PDF source as the tests arrange it: by default at the level A1, with vocabulary cards laid out as a word list
 * with examples.
 */
export type PdfSourceRow = Pick<SourceRow, "id" | "name" | "cardTypes" | "newCardIntroduction"> & {
  /** `null` stores none. */
  languageLevel?: string | null;
  /** As stored, such as `FLOWING_TEXT`; `null` stores none. */
  formatType?: string | null;
  /** The content of its file. */
  pdf: Buffer;
  /** `<id>.pdf` by default. */
  fileName?: string;
  /** 1 by default. */
  startPage?: number;
  /** None (`null`) by default. */
  lastVisitedPage?: number | null;
  /** None (`null`) by default. */
  groupId?: string | null;
};

/** Adds a PDF source with its file. */
export async function createPdfSource({
  id,
  name,
  pdf,
  fileName = `${id}.pdf`,
  startPage = 1,
  lastVisitedPage = null,
  languageLevel = "A1",
  cardTypes = "VOCABULARY",
  formatType = "WORD_LIST_WITH_EXAMPLES",
  groupId = null,
  newCardIntroduction,
}: PdfSourceRow): Promise<void> {
  await createSource({ id, name, languageLevel, sourceType: "PDF", cardTypes, groupId, newCardIntroduction });
  await pool.query(
    `UPDATE learn_language.sources
     SET start_page = $2, format_type = $3 WHERE id = $1`,
    [id, startPage, formatType],
  );
  await addPdf({ sourceId: id, fileName, pdf, lastVisitedPage });
}

/** Stores an uploaded file, which belongs to no source by itself, in place of any other of its name. */
export async function storeFile(fileName: string, data: Buffer): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.document_files (file_name, data) VALUES ($1, $2)
     ON CONFLICT (file_name) DO UPDATE SET data = EXCLUDED.data`,
    [fileName, data],
  );
}

/** The names of all stored PDFs, whether or not a source has them, in ascending order. */
export async function storedFiles(): Promise<string[]> {
  const { rows } = await pool.query<{ file_name: string }>(
    `SELECT file_name FROM learn_language.document_files ORDER BY file_name COLLATE "C"`,
  );
  return rows.map(({ file_name }) => file_name);
}

/**
 * Gives a source another PDF, after those it has. With `lastVisitedPage` it is the PDF shown last. Sources with a PDF
 * of the same name share its file, the one stored last.
 */
export async function addPdf({
  sourceId,
  fileName,
  pdf,
  lastVisitedPage = null,
}: {
  sourceId: string;
  fileName: string;
  pdf: Buffer;
  /** None (`null`) by default. */
  lastVisitedPage?: number | null;
}): Promise<void> {
  await storeFile(fileName, pdf);
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO learn_language.documents (source_id, file_name) VALUES ($1, $2) RETURNING id`,
    [sourceId, fileName],
  );
  if (lastVisitedPage !== null) {
    await pool.query(
      `UPDATE learn_language.sources SET bookmarked_page = $2, bookmarked_document_id = $3 WHERE id = $1`,
      [sourceId, lastVisitedPage, rows[0].id],
    );
  }
}

/** A page image: the file it was added from. */
export type PageImageFile = { fileName: string; data: Buffer };

/** Adds an image collection, by default at the level A1, with `images` as its pages from page 1 on. */
export async function createImageCollection({
  id,
  name,
  languageLevel = "A1",
  cardTypes = "VOCABULARY",
  formatType = "FLOWING_TEXT",
  images,
  lastVisitedPage = null,
  groupId,
  newCardIntroduction,
}: Pick<SourceRow, "id" | "name" | "cardTypes" | "groupId" | "newCardIntroduction"> & {
  languageLevel?: string;
  /** `FLOWING_TEXT` by default; `null` stores none. */
  formatType?: string | null;
  images: PageImageFile[];
  /** None (`null`) by default. */
  lastVisitedPage?: number | null;
}): Promise<void> {
  await createSource({ id, name, languageLevel, sourceType: "IMAGES", cardTypes, groupId, newCardIntroduction });
  await pool.query(
    `UPDATE learn_language.sources
     SET start_page = 1, format_type = $2, bookmarked_page = $3 WHERE id = $1`,
    [id, formatType, lastVisitedPage],
  );
  for (const [index, image] of images.entries()) {
    await addPageImage({ sourceId: id, page: index + 1, ...image });
  }
}

/** Gives a source an image as its page `page`. */
export async function addPageImage({
  sourceId,
  page,
  fileName,
  data,
}: PageImageFile & { sourceId: string; page: number }): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.documents (source_id, file_name, page_number, image_data) VALUES ($1, $2, $3, $4)`,
    [sourceId, fileName, page, data],
  );
}

/** The page images of the source `sourceId`, in the order of their pages. */
export async function pageImages(sourceId: string): Promise<{ page: number; fileName: string }[]> {
  const { rows } = await pool.query<{ page: number; fileName: string }>(
    `SELECT page_number AS page, file_name AS "fileName" FROM learn_language.documents
     WHERE source_id = $1 AND page_number IS NOT NULL ORDER BY page_number, id`,
    [sourceId],
  );
  return rows;
}

/** The identifier of the image on the page `page` of the source `sourceId`. */
export async function pageImageId(sourceId: string, page: number): Promise<number> {
  const { rows } = await pool.query<{ id: number }>(
    `SELECT id FROM learn_language.documents WHERE source_id = $1 AND page_number = $2`,
    [sourceId, page],
  );
  return rows[0].id;
}

/** The content types of photos by the ending of their file name, as far as tests arrange them. */
const photoTypes: Record<string, string> = { png: "image/png", jpg: "image/jpeg" };

/** Lets a photo wait at the source `sourceId` for 24 hours from `capturedAt`, by default one that Anna has just captured. */
export async function createPendingPhoto({
  sourceId,
  fileName,
  data,
  capturedAt = new Date(),
  userId = anna,
}: PageImageFile & { sourceId: string; capturedAt?: Date; userId?: User }): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.pending_photos
       (id, user_id, source_id, image_data, content_type, created_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6::timestamptz AT TIME ZONE 'UTC',
             $6::timestamptz AT TIME ZONE 'UTC' + interval '24 hours')`,
    [randomUUID(), userId, sourceId, data, photoTypes[fileName.slice(fileName.lastIndexOf(".") + 1)], capturedAt],
  );
}

/** A photo for grammar cards, as the product stores it. */
export type StoredPhoto = { userId: string; contentType: string; data: Buffer; capturedAt: Date; expiresAt: Date };

/** The photos stored for the source `sourceId`, also expired ones, in the order they were captured. */
export async function pendingPhotos(sourceId: string): Promise<StoredPhoto[]> {
  const { rows } = await pool.query<StoredPhoto>(
    `SELECT user_id AS "userId", content_type AS "contentType", image_data AS data,
            created_at AT TIME ZONE 'UTC' AS "capturedAt", expires_at AT TIME ZONE 'UTC' AS "expiresAt"
     FROM learn_language.pending_photos WHERE source_id = $1 ORDER BY created_at`,
    [sourceId],
  );
  return rows;
}

/** A word of a word list that waits at a word triage source, as the product stores it. */
export type WaitingWord = {
  word: string;
  wordType: string | null;
  article: string | null;
  count: number;
  sentences: string[];
};

/**
 * Lets words wait at the source `sourceId` as if they had been uploaded in this order at `uploadedAt`, by default just
 * now. A word occurs once and has no type, article or sentences unless given.
 */
export async function createWaitingWords(
  sourceId: string,
  words: (Pick<WaitingWord, "word"> & Partial<WaitingWord>)[],
  uploadedAt = new Date(),
): Promise<void> {
  for (const { word, wordType = null, article = null, count = 1, sentences = [] } of words) {
    await pool.query(
      `INSERT INTO learn_language.word_import_candidates
         (source_id, lemma, word_type, article, occurrence_count, examples, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', $7::timestamptz AT TIME ZONE 'UTC')`,
      [sourceId, word, wordType, article, count, JSON.stringify(sentences), uploadedAt],
    );
  }
}

/** The words stored as waiting at the source `sourceId`, also expired ones, in the order they were uploaded. */
export async function waitingWords(sourceId: string): Promise<WaitingWord[]> {
  const { rows } = await pool.query<WaitingWord>(
    `SELECT lemma AS word, word_type AS "wordType", article, occurrence_count AS count, examples AS sentences
     FROM learn_language.word_import_candidates WHERE source_id = $1 AND status = 'PENDING' ORDER BY id`,
    [sourceId],
  );
  return rows;
}

/** The identifiers of the words that `waitingWords` gives, in the same order. */
export async function waitingWordIds(sourceId: string): Promise<number[]> {
  const { rows } = await pool.query<{ id: number }>(
    `SELECT id FROM learn_language.word_import_candidates WHERE source_id = $1 AND status = 'PENDING' ORDER BY id`,
    [sourceId],
  );
  return rows.map(({ id }) => id);
}

/** A word the learner has decided on, as stored until the triage is finished. */
export type DecidedWord = { word: string; decision: "KNOWN" | "LEARN" };

/**
 * Makes the product remember decisions at the source `sourceId` on words uploaded at `uploadedAt`, by default just now. A
 * decision has added no known word unless given. The known words themselves are not added.
 */
export async function createDecidedWords(
  sourceId: string,
  words: (DecidedWord & { knownWordCreated?: boolean })[],
  uploadedAt = new Date(),
): Promise<void> {
  for (const { word, decision, knownWordCreated = false } of words) {
    await pool.query(
      `INSERT INTO learn_language.word_import_candidates
         (source_id, lemma, occurrence_count, examples, status, known_word_created, created_at)
       VALUES ($1, $2, 1, '[]', $3, $4, $5::timestamptz AT TIME ZONE 'UTC')`,
      [sourceId, word, decision, decision === "KNOWN" ? knownWordCreated : null, uploadedAt],
    );
  }
}

/** The decisions stored at the source `sourceId`, also expired ones, in the order their words were uploaded. */
export async function decidedWords(sourceId: string): Promise<DecidedWord[]> {
  const { rows } = await pool.query<DecidedWord>(
    `SELECT lemma AS word, status AS decision
     FROM learn_language.word_import_candidates WHERE source_id = $1 AND status <> 'PENDING' ORDER BY id`,
    [sourceId],
  );
  return rows;
}

/** The identifiers of the words that `decidedWords` gives, in the same order. */
export async function decidedWordIds(sourceId: string): Promise<number[]> {
  const { rows } = await pool.query<{ id: number }>(
    `SELECT id FROM learn_language.word_import_candidates WHERE source_id = $1 AND status <> 'PENDING' ORDER BY id`,
    [sourceId],
  );
  return rows.map(({ id }) => id);
}

/** The edges of an area from its page's top left corner: in points, or for a page image in shares of its width and height. */
export type AreaEdges = { left: number; top: number; right: number; bottom: number };

/** An area of a page of the PDF `fileName`, or of the page image that was added from this file. */
export type PlacedArea = { fileName: string; page: number; edges: AreaEdges };

/**
 * Makes the product remember an area of a page of the source's PDF `fileName`, or of the page image of that name on this
 * page, as if cards had been created from it.
 */
export async function rememberArea({
  sourceId,
  fileName,
  page,
  edges: { left, top, right, bottom },
}: PlacedArea & { sourceId: string }): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.extraction_regions (source_id, document_id, page_number, x, y, width, height)
     SELECT source_id, id, $3, $4, $5, $6, $7 FROM learn_language.documents
     -- Only a page image has a page number of its own, and two of them may have the same name.
     WHERE source_id = $1 AND file_name = $2 AND (page_number IS NULL OR page_number = $3)`,
    [sourceId, fileName, page, left, top, right - left, bottom - top],
  );
}

/** The areas the product remembers for the source `sourceId`, in the order they were remembered. */
export async function rememberedAreas(sourceId: string): Promise<PlacedArea[]> {
  const { rows } = await pool.query<{ fileName: string; page: number } & AreaEdges>(
    `SELECT documents.file_name AS "fileName", areas.page_number AS page, areas.x AS left, areas.y AS top,
            areas.x + areas.width AS right, areas.y + areas.height AS bottom
     FROM learn_language.extraction_regions AS areas
     LEFT JOIN learn_language.documents ON documents.id = areas.document_id
     WHERE areas.source_id = $1 ORDER BY areas.id`,
    [sourceId],
  );
  return rows.map(({ fileName, page, ...edges }) => ({ fileName, page, edges }));
}

/** The page of the source with the identifier `id` shown last, and the PDF it belongs to. */
export async function lastVisited(
  id: string,
): Promise<{ page: number | null; fileName: string | null } | undefined> {
  const { rows } = await pool.query<{ page: number | null; fileName: string | null }>(
    `SELECT bookmarked_page AS page, documents.file_name AS "fileName"
     FROM learn_language.sources
     LEFT JOIN learn_language.documents ON documents.id = sources.bookmarked_document_id
     WHERE sources.id = $1`,
    [id],
  );
  return rows[0];
}

/** What the product remembers about a source only because it is a PDF source. */
export type PdfSettings = {
  startPage: number | null;
  formatType: string | null;
  lastVisitedPage: number | null;
  /** The PDFs of the source, in the order they were added. */
  fileNames: string[];
};

/** The PDF settings of the source with the identifier `id`, or `undefined` when there is none. */
export async function pdfSettings(id: string): Promise<PdfSettings | undefined> {
  const { rows } = await pool.query<PdfSettings>(
    `SELECT start_page AS "startPage", format_type AS "formatType", bookmarked_page AS "lastVisitedPage",
            ARRAY(SELECT file_name::text FROM learn_language.documents
                  WHERE source_id = sources.id AND page_number IS NULL ORDER BY documents.id) AS "fileNames"
     FROM learn_language.sources WHERE id = $1`,
    [id],
  );
  return rows[0];
}

/** Removes the source with the identifier `id`, if there is one. */
export async function deleteSource(id: string): Promise<void> {
  await pool.query(`DELETE FROM learn_language.sources WHERE id = $1`, [id]);
}

/** The identifiers of the source's cards, in ascending order. */
export async function cardIds(sourceId: string): Promise<string[]> {
  const { rows } = await pool.query<{ id: string }>(
    `SELECT id FROM learn_language.cards WHERE source_id = $1 ORDER BY id COLLATE "C"`,
    [sourceId],
  );
  return rows.map(({ id }) => id);
}

/** Removes the card with the identifier `id`, if there is one. */
export async function deleteCard(id: string): Promise<void> {
  await pool.query(`DELETE FROM learn_language.cards WHERE id = $1`, [id]);
}

/**
 * Sets how ready to study the card `cardId` is: `DRAFT`, `READY`, or
 * `IN_REVIEW` for a card still waiting in review.
 */
export async function setReadiness(cardId: string, readiness: string): Promise<void> {
  await pool.query(`UPDATE learn_language.cards SET readiness = $2 WHERE id = $1`, [cardId, readiness]);
}

/** Sets how many times the card `cardId` was graded, as when it is graded on another device meanwhile. */
export async function setReps(cardId: string, reps: number): Promise<void> {
  await pool.query(`UPDATE learn_language.cards SET reps = $2 WHERE id = $1`, [cardId, reps]);
}

/** Makes the card `cardId` next due at `due`, as when it is rescheduled elsewhere while it is studied. */
export async function setDue(cardId: string, due: Date): Promise<void> {
  // The column holds UTC without a time zone.
  await pool.query(`UPDATE learn_language.cards SET due = $2::timestamptz AT TIME ZONE 'UTC' WHERE id = $1`, [
    cardId,
    due,
  ]);
}

/** A study session as the tests arrange it, holding `cardIds` in that order. */
export type StudySessionRow = {
  id: string;
  sourceId: string;
  createdAt: Date;
  cardIds: string[];
  /** `SOLO`, or `WITH_PARTNER` for a session studied together; `SOLO` by default. */
  studyMode?: string;
};

/** Adds a study session of the source, started at `createdAt`, with its cards in the given order. */
export async function createStudySession({
  id,
  sourceId,
  createdAt,
  cardIds,
  studyMode = "SOLO",
}: StudySessionRow): Promise<void> {
  // The column holds UTC without a time zone.
  await pool.query(
    `INSERT INTO learn_language.study_sessions (id, source_id, created_at, study_mode)
     VALUES ($1, $2, $3::timestamptz AT TIME ZONE 'UTC', $4)`,
    [id, sourceId, createdAt, studyMode],
  );
  await pool.query(
    `INSERT INTO learn_language.study_session_cards (session_id, card_id, position)
     SELECT $1, card_id, position - 1 FROM unnest($2::text[]) WITH ORDINALITY AS t(card_id, position)`,
    [id, cardIds],
  );
}

/** The identifiers of the cards the study session `sessionId` holds, in its order. */
export async function getStudySessionCards(sessionId: string): Promise<string[]> {
  const { rows } = await pool.query<{ card_id: string }>(
    `SELECT card_id FROM learn_language.study_session_cards WHERE session_id = $1 ORDER BY position, id`,
    [sessionId],
  );
  return rows.map(({ card_id }) => card_id);
}

/** A card of a study session, with its person: a partner's identifier, or `null` for the learner. */
export type SessionCard = { cardId: string; position: number; learningPartnerId: number | null };

/** The cards the latest study session of the source `sourceId` holds, in its order. */
export async function todaySession(sourceId: string): Promise<SessionCard[]> {
  const { rows } = await pool.query<SessionCard>(
    `SELECT card_id AS "cardId", position, learning_partner_id AS "learningPartnerId"
     FROM learn_language.study_session_cards
     WHERE session_id = (SELECT id FROM learn_language.study_sessions WHERE source_id = $1
                         ORDER BY created_at DESC LIMIT 1)
     ORDER BY position, id`,
    [sourceId],
  );
  return rows;
}

/** The identifiers of the cards the latest study session of the source `sourceId` holds, in its order. */
export async function todaySessionCards(sourceId: string): Promise<string[]> {
  return (await todaySession(sourceId)).map(({ cardId }) => cardId);
}

/** How many study sessions of the source `sourceId` the product remembers, of any day. */
export async function studySessionCount(sourceId: string): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM learn_language.study_sessions WHERE source_id = $1`,
    [sourceId],
  );
  return rows[0].count;
}

/** Removes every study session of the source `sourceId`, so that its next one starts afresh. */
export async function deleteStudySessions(sourceId: string): Promise<void> {
  await pool.query(`DELETE FROM learn_language.study_sessions WHERE source_id = $1`, [sourceId]);
}

/** A picture of an example as the tests arrange it: PNG bytes under the identifier `id` (a UUID), by default a new one. */
export type ExampleImageRow = { id?: string; png: Buffer };

/** Stores the PNG picture `png` under `id`, for a card's example to refer to. Returns its id. */
export async function createExampleImage({ id = randomUUID(), png }: ExampleImageRow): Promise<string> {
  await pool.query(
    `INSERT INTO learn_language.example_images (id, content_type, data, created_at)
     VALUES ($1, 'image/png', $2, now() AT TIME ZONE 'UTC')`,
    [id, png],
  );
  return id;
}

/** The identifiers of every stored picture, in no particular order. */
export async function exampleImageIds(): Promise<string[]> {
  const { rows } = await pool.query<{ id: string }>("SELECT id FROM learn_language.example_images");
  return rows.map(({ id }) => id);
}

/** Makes the product remember whether front audio is on: whether the Hungarian texts of cards need audio. */
export async function setFrontAudio(isEnabled: boolean): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.audio_settings (key, value) VALUES ('front-disabled', $1)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    [isEnabled ? 0 : 1],
  );
}

/** The stored front audio choice, 1 for off and 0 for on, or `undefined` while there is none. */
export async function rememberedFrontAudio(): Promise<number | undefined> {
  const { rows } = await pool.query<{ value: number }>(
    "SELECT value FROM learn_language.audio_settings WHERE key = 'front-disabled'",
  );
  return rows[0]?.value;
}

/** The version Diesel records for the migration `create_audio_settings`. */
const frontAudioSetupVersion = "202612301807580000";

/**
 * Makes the product forget that it has been set up to remember front audio, so
 * the next start of the server sets that up again on the choice stored by then.
 */
export async function forgetFrontAudioSetup(): Promise<void> {
  await forgetMigration(frontAudioSetupVersion);
}

/** An audio of a card, as the product remembers it. */
export type CardAudio = {
  /** What it reads. */
  text: string;
  /** `de` or `hu`. */
  language: string;
  /** The voice's identifier at its provider. */
  voiceId: string;
  /** The provider's name of the voice model, such as `eleven_v3`. */
  model: string;
  /** Whether it is the audio chosen for its text. */
  isSelected: boolean;
  /** A WAV file. */
  sound: Buffer;
};

/**
 * Adds an audio to the card `cardId`: by default the chosen one for its text, a short tone made by the test
 * voice of its language with the model `eleven_v3`. Returns its id.
 */
export async function createCardAudio({
  cardId,
  text,
  language,
  voiceId = `test-voice-${language}`,
  model = "eleven_v3",
  isSelected = true,
  sound = wav(0.2),
}: { cardId: string } & Pick<CardAudio, "text" | "language"> & Partial<CardAudio>): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO learn_language.card_audio
       (id, card_id, text, language, voice_id, model, is_selected, data, created_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, now() AT TIME ZONE 'UTC')
     RETURNING id`,
    [cardId, text, language, voiceId, model, isSelected, sound],
  );
  return rows[0].id;
}

/** What the audio with the identifier `id` reads and who reads it, or `undefined` when there is none. */
export async function findCardAudio(
  id: string,
): Promise<Pick<CardAudio, "text" | "language" | "voiceId"> | undefined> {
  const { rows } = await pool.query<Pick<CardAudio, "text" | "language" | "voiceId">>(
    `SELECT text, language, voice_id AS "voiceId" FROM learn_language.card_audio WHERE id = $1`,
    [id],
  );
  return rows[0];
}

/** Every audio of the card `cardId`, in ascending order of text, then language. */
export async function cardAudio(cardId: string): Promise<CardAudio[]> {
  const { rows } = await pool.query<CardAudio>(
    `SELECT text, language, voice_id AS "voiceId", model, is_selected AS "isSelected", data AS sound
     FROM learn_language.card_audio WHERE card_id = $1 ORDER BY text COLLATE "C", language, id`,
    [cardId],
  );
  return rows;
}

/** A learner's Pomodoro, as the product remembers it: with the end or, while it is paused, the time left. */
export type StoredPomodoro = {
  /** When it ends, in milliseconds since 1970 (UTC). */
  endsAt?: number;
  /** How long a paused one still has to run, in milliseconds. */
  remainingMs?: number;
  /** 1 for the learner's first Pomodoro, growing by 1 with every change. */
  version: number;
};

/**
 * Makes the product remember a Pomodoro for the learner `userId` (their token's `sub`), by default their
 * first: a paused one with `remainingMs`, any other with `endsAt`.
 */
export async function createPomodoro({
  userId,
  endsAt,
  remainingMs,
  version = 1,
}: { userId: string } & Partial<StoredPomodoro>): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.pomodoro_timers (user_id, ends_at, remaining_ms, version)
     VALUES ($1, $2, $3, $4)`,
    [userId, endsAt, remainingMs, version],
  );
}

/** The Pomodoro remembered for the learner `userId`, or `undefined` when there is none. */
export async function getPomodoro(userId: string): Promise<StoredPomodoro | undefined> {
  // As JSON, since pg returns a bigint column as a string.
  const { rows } = await pool.query<{ pomodoro: StoredPomodoro }>(
    `SELECT json_strip_nulls(json_build_object(
       'endsAt', ends_at, 'remainingMs', remaining_ms, 'version', version)) AS pomodoro
     FROM learn_language.pomodoro_timers WHERE user_id = $1`,
    [userId],
  );
  return rows[0]?.pomodoro;
}

/** Billing trouble at an AI provider, as the product remembers it. */
export type BillingIssueRow = {
  /** The provider as stored. */
  provider: "OPENAI" | "ANTHROPIC" | "XAI" | "GOOGLE" | "ELEVENLABS";
  /** Names the last refusal; by default a new one. */
  occurrenceId?: string;
  /** When the trouble began; by default with the last refusal. */
  first?: Date;
  /** When the provider last refused work for billing reasons. */
  last: Date;
};

/**
 * Makes the product remember billing trouble at a provider. Trouble it already
 * has there is renewed: it keeps its beginning and gets this last refusal.
 */
export async function createBillingIssue({
  provider,
  occurrenceId = randomUUID(),
  last,
  first = last,
}: BillingIssueRow): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.provider_billing_issues
       (provider, occurrence_id, first_detected_at, last_detected_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (provider) DO UPDATE
       SET occurrence_id = excluded.occurrence_id, last_detected_at = excluded.last_detected_at`,
    [provider, occurrenceId, first, last],
  );
}

/** All billing trouble the product remembers, in ascending order of provider. */
export async function billingIssues(): Promise<Required<BillingIssueRow>[]> {
  const { rows } = await pool.query<Required<BillingIssueRow>>(
    `SELECT provider, occurrence_id AS "occurrenceId", first_detected_at AS first, last_detected_at AS last
     FROM learn_language.provider_billing_issues ORDER BY provider COLLATE "C"`,
  );
  return rows;
}

/**
 * Moves trouble the product has noticed itself to the times of a scenario: its last refusal, and its beginning
 * unless that is to stay as the product remembers it.
 */
export async function setBillingTimes(
  provider: BillingIssueRow["provider"],
  { first, last }: Pick<BillingIssueRow, "first" | "last">,
): Promise<void> {
  await pool.query(
    `UPDATE learn_language.provider_billing_issues
     SET first_detected_at = coalesce($2, first_detected_at), last_detected_at = $3
     WHERE provider = $1`,
    [provider, first, last],
  );
}
