// Node only: direct access to the test pod's PostgreSQL, for arranging and
// resetting state. Features add their arrangement helpers here, with the SQL
// of the legacy suite's test/utils.ts.
import { randomUUID } from "node:crypto";
import pg from "pg";
import { pod } from "./pod.ts";

const pool = new pg.Pool({
  host: "localhost",
  port: pod.dbPort,
  database: "test",
  user: "postgres",
  password: "postgres",
});

/**
 * Empties every app table, keeping Diesel's migration table. A table holding
 * seed rows from the legacy changelog that the app never re-creates must be
 * excluded here, as reference data.
 */
export async function resetState(): Promise<void> {
  const { rows } = await pool.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'learn_language'
       AND table_type = 'BASE TABLE'
       AND table_name <> '__diesel_schema_migrations'`,
  );
  if (rows.length > 0) {
    const tables = rows.map(({ table_name }) => `learn_language."${table_name}"`).join(", ");
    await pool.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
  }
}

/** Inserts a source with the stored (upper-case) enum names, as the legacy helper does. */
export async function createSource(params: {
  id: string;
  name: string;
  startPage?: number;
  /** `null` stores no level, which the legacy helper's type did not allow. */
  languageLevel: string | null;
  cardTypes: string[];
  formatType?: string;
  sourceType?: string;
  bookmarkedPage?: number | null;
  bookmarkedDocumentId?: number | null;
  cardLimit?: number | null;
  newCardLimit?: number | null;
  typingPractice?: boolean;
  aiLanguage?: string;
  learningPartnerId?: number | null;
  groupId?: string | null;
}): Promise<void> {
  const {
    id,
    name,
    startPage,
    languageLevel,
    cardTypes,
    formatType = null,
    sourceType = "PDF",
    bookmarkedPage = null,
    bookmarkedDocumentId = null,
    cardLimit = null,
    newCardLimit = null,
    typingPractice = false,
    aiLanguage = "HUNGARIAN",
    learningPartnerId = null,
    groupId = null,
  } = params;

  await pool.query(
    `INSERT INTO learn_language.sources (id, name, start_page, language_level, card_types, format_type, source_type, bookmarked_page, bookmarked_document_id, card_limit, new_card_limit, typing_practice, ai_language, learning_partner_id, group_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
    [
      id,
      name,
      startPage,
      languageLevel,
      cardTypes.join(","),
      formatType,
      sourceType,
      bookmarkedPage,
      bookmarkedDocumentId,
      cardLimit,
      newCardLimit,
      typingPractice,
      aiLanguage,
      learningPartnerId,
      groupId,
    ],
  );
}

export async function createDocument(params: {
  sourceId: string;
  fileName: string;
  pageNumber?: number | null;
}): Promise<number> {
  const { sourceId, fileName, pageNumber = null } = params;

  const result = await pool.query<{ id: number }>(
    `INSERT INTO learn_language.documents (source_id, file_name, page_number)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [sourceId, fileName, pageNumber],
  );
  return result.rows[0]!.id;
}

/** Legacy `getSource`: the stored source with its card types split on `,`, or `null`. */
export async function getSource(id: string): Promise<{
  id: string;
  name: string;
  startPage: number;
  languageLevel: string;
  cardTypes: string[];
  formatType: string;
  sourceType: string | null;
  bookmarkedPage: number | null;
  bookmarkedDocumentId: number | null;
  cardLimit: number | null;
  newCardLimit: number | null;
  typingPractice: boolean;
  aiLanguage: string;
  learningPartnerId: number | null;
  groupId: string | null;
} | null> {
  const result = await pool.query(
    `SELECT id, name, start_page as "startPage",
            language_level as "languageLevel", card_types as "cardTypes",
            format_type as "formatType", source_type as "sourceType",
            bookmarked_page as "bookmarkedPage",
            bookmarked_document_id as "bookmarkedDocumentId",
            card_limit as "cardLimit",
            new_card_limit as "newCardLimit",
            typing_practice as "typingPractice",
            ai_language as "aiLanguage",
            learning_partner_id as "learningPartnerId",
            group_id as "groupId"
     FROM learn_language.sources
     WHERE id = $1`,
    [id],
  );

  if (result.rows.length === 0) {
    return null;
  }

  const row = result.rows[0];
  return {
    ...row,
    cardTypes: row.cardTypes ? row.cardTypes.split(",") : [],
  };
}

/** Legacy `getDocuments`: the source's documents, PDFs (no page number) first. */
export async function getDocuments(sourceId: string): Promise<
  Array<{
    id: number;
    fileName: string;
    pageNumber: number | null;
  }>
> {
  const result = await pool.query(
    `SELECT id, file_name as "fileName", page_number as "pageNumber"
     FROM learn_language.documents
     WHERE source_id = $1
     ORDER BY page_number NULLS FIRST`,
    [sourceId],
  );
  return result.rows;
}

/** The sources and PDF documents the legacy suite seeds before every UI test. */
export async function createDefaultSources(): Promise<void> {
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    startPage: 9,
    languageLevel: "A1",
    cardTypes: ["VOCABULARY"],
    formatType: "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
    bookmarkedPage: 9,
    cardLimit: 50,
  });
  await createDocument({
    sourceId: "goethe-a1",
    fileName: "A1_SD1_Wortliste_02.pdf",
  });

  await createSource({
    id: "goethe-a2",
    name: "Goethe A2",
    startPage: 8,
    languageLevel: "A2",
    cardTypes: ["VOCABULARY"],
    formatType: "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
    bookmarkedPage: 8,
  });
  await createDocument({
    sourceId: "goethe-a2",
    fileName: "Goethe-Zertifikat_A2_Wortliste.pdf",
  });

  await createSource({
    id: "goethe-b1",
    name: "Goethe B1",
    startPage: 16,
    languageLevel: "B1",
    cardTypes: ["VOCABULARY"],
    formatType: "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
    bookmarkedPage: null,
  });
  await createDocument({
    sourceId: "goethe-b1",
    fileName: "Goethe-Zertifikat_B1_Wortliste.pdf",
  });
  await createSource({
    id: "speech-a1",
    name: "Speech A1",
    startPage: 1,
    languageLevel: "A1",
    cardTypes: ["SPEECH"],
    formatType: "FLOWING_TEXT",
    sourceType: "IMAGES",
  });

  await createSource({
    id: "grammar-a1",
    name: "Grammar A1",
    startPage: 1,
    languageLevel: "A1",
    cardTypes: ["GRAMMAR"],
    formatType: "FLOWING_TEXT",
    sourceType: "IMAGES",
  });
}

/**
 * Stores a source's `new_card_introduction` (`DIRECT` or `TABLE`). The legacy
 * suite sets it through `PUT /api/source/{id}`, which a later item brings.
 */
export async function setNewCardIntroduction(sourceId: string, value: string): Promise<void> {
  await pool.query(`UPDATE learn_language.sources SET new_card_introduction = $1 WHERE id = $2`, [value, sourceId]);
}

/** Legacy `cleanupDbRecords`: empty tables, then the default sources unless `withSources`. */
export async function cleanupDbRecords({ withSources }: { withSources?: boolean } = {}): Promise<void> {
  await resetState();

  if (!withSources) {
    await createDefaultSources();
  }
}

/**
 * Runs SQL for arrangements and checks no legacy helper covers, such as a
 * stored value a helper cannot express.
 */
export async function query<Row extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<Row[]> {
  const result = await pool.query<Row>(text, values);
  return result.rows;
}

interface CardData {
  word?: string;
  type?: string;
  translation?: Record<string, string>;
  forms?: any[];
  examples?: any[];
  [key: string]: any;
}

export async function createCard(params: {
  cardId: string;
  sourceId: string;
  data: CardData;
  cardType?: string;
  state?: string;
  learningSteps?: number;
  due?: Date;
  stability?: number;
  difficulty?: number;
  sourcePageNumber?: number;
  lastReview?: Date | null;
  elapsedDays?: number;
  scheduledDays?: number;
  reps?: number;
  lapses?: number;
  readiness?: string;
  flagged?: boolean;
}): Promise<void> {
  const {
    cardId,
    sourceId,
    data,
    cardType = "VOCABULARY",
    state = "NEW",
    learningSteps = 0,
    due = new Date(Date.now() - 86400000), // 1 day ago
    stability = 0.0,
    difficulty = 0.0,
    sourcePageNumber = 1,
    lastReview = null,
    elapsedDays = 0,
    scheduledDays = 0,
    reps = 0,
    lapses = 0,
    readiness = "READY",
    flagged = false,
  } = params;

  await pool.query(
    `INSERT INTO learn_language.cards (
      id, source_id, source_page_number, data, type, state, learning_steps,
      stability, difficulty, due, last_review, elapsed_days, scheduled_days,
      reps, lapses, readiness, flagged
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
    )`,
    [
      cardId,
      sourceId,
      sourcePageNumber,
      JSON.stringify(data),
      cardType,
      state,
      learningSteps,
      stability,
      difficulty,
      due,
      lastReview,
      elapsedDays,
      scheduledDays,
      reps,
      lapses,
      readiness,
      flagged,
    ],
  );
}

interface CardSpec {
  state: string;
  count: number;
  due_date: Date;
}

/**
 * Legacy `createCardsWithStates`: per spec `count` cards with ids
 * `${sourceId}_${state}_${i}`, due one second apart across all specs.
 */
export async function createCardsWithStates(
  sourceId: string,
  cardsToCreate: CardSpec[],
  baseTranslations: Record<string, string> = {
    en: "test",
    hu: "teszt",
    ch: "test",
  },
): Promise<void> {
  function getWordData(state: string, index: number): CardData {
    const stateName = state.toLowerCase();
    const word = `${stateName}_${index}`;
    return {
      word,
      type: "NOUN",
      translation: Object.fromEntries(Object.entries(baseTranslations).map(([code, trans]) => [code, `${trans}_${word}`])),
      forms: [],
      examples: [],
    };
  }

  let cardOffset = 0;

  for (const cardSpec of cardsToCreate) {
    const { state, count, due_date } = cardSpec;

    for (let i = 0; i < count; i++) {
      const cardId = `${sourceId}_${state.toLowerCase()}_${i}`;
      const adjustedDueDate = new Date(due_date.getTime() + cardOffset * 1000);

      await createCard({
        cardId,
        sourceId,
        data: getWordData(state, i),
        state,
        learningSteps: ["LEARNING", "RELEARNING"].includes(state) ? 1 : 0,
        due: adjustedDueDate,
      });

      cardOffset++;
    }
  }
}

export async function createStudySession(params: {
  sourceId: string;
  cardIds: string[];
  studyMode?: string;
  /** Stored as the legacy UTC `timestamp`; defaults to now. */
  createdAt?: Date;
}): Promise<string> {
  const { sourceId, cardIds, studyMode = "SOLO", createdAt } = params;
  const sessionId = randomUUID();

  await pool.query(
    `INSERT INTO learn_language.study_sessions (id, source_id, created_at, study_mode)
     VALUES ($1, $2, COALESCE($4::timestamp, NOW()), $3)`,
    [sessionId, sourceId, studyMode, createdAt ? createdAt.toISOString().replace("Z", "") : null],
  );

  for (let i = 0; i < cardIds.length; i++) {
    await pool.query(
      `INSERT INTO learn_language.study_session_cards (session_id, card_id, position, version)
       VALUES ($1, $2, $3, 0)`,
      [sessionId, cardIds[i], i],
    );
  }

  return sessionId;
}

/** Legacy `createReviewLog`: one review log row, its id returned. */
export async function createReviewLog(params: {
  cardId: string;
  learningPartnerId?: number | null;
  rating: number;
  review?: Date;
  state?: string;
  stability?: number;
  difficulty?: number;
  elapsedDays?: number;
  scheduledDays?: number;
  learningSteps?: number | null;
  due?: Date;
}): Promise<number> {
  const {
    cardId,
    learningPartnerId = null,
    rating,
    review = new Date(),
    state = "LEARNING",
    stability = 1.0,
    difficulty = 5.0,
    elapsedDays = 0,
    scheduledDays = 1,
    learningSteps = null,
    due = new Date(),
  } = params;

  const result = await pool.query<{ id: number }>(
    `INSERT INTO learn_language.review_logs (
        card_id, learning_partner_id, rating, review, state, stability,
        difficulty, elapsed_days, scheduled_days, learning_steps, due
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id`,
    [
      cardId,
      learningPartnerId,
      rating,
      review,
      state,
      stability,
      difficulty,
      elapsedDays,
      scheduledDays,
      learningSteps,
      due,
    ],
  );
  return result.rows[0].id;
}

export async function getStudySessionCardsBySource(sourceId: string): Promise<
  Array<{
    cardId: string;
    position: number;
    learningPartnerId: number | null;
  }>
> {
  const result = await pool.query(
    `SELECT c.id as "cardId", ssc.position, ssc.learning_partner_id as "learningPartnerId"
     FROM learn_language.study_session_cards ssc
     JOIN learn_language.cards c ON ssc.card_id = c.id
     JOIN learn_language.study_sessions ss ON ssc.session_id = ss.id
     WHERE ss.source_id = $1
       AND ss.created_at >= CURRENT_DATE
     ORDER BY ssc.position`,
    [sourceId],
  );
  return result.rows;
}

export async function getReviewLogsByCardId(cardId: string): Promise<
  Array<{
    cardId: string;
    rating: number;
    state: string;
    stability: number;
    difficulty: number;
    learningPartnerId: number | null;
  }>
> {
  const result = await pool.query(
    `SELECT card_id as "cardId", rating, state,
            stability::float as stability, difficulty::float as difficulty,
            learning_partner_id as "learningPartnerId"
     FROM learn_language.review_logs
     WHERE card_id = $1
     ORDER BY id`,
    [cardId],
  );
  return result.rows;
}

export async function getReviewLogs(): Promise<
  Array<{
    id: number;
    cardId: string;
    learningPartnerId: number | null;
    rating: number;
  }>
> {
  const result = await pool.query(
    `SELECT id, card_id as "cardId", learning_partner_id as "learningPartnerId", rating
     FROM learn_language.review_logs
     ORDER BY id`,
  );
  return result.rows;
}

export async function getCardFromDb(cardId: string): Promise<{
  state: string;
  reps: number;
  stability: number;
  difficulty: number;
  readiness: string;
  flagged: boolean;
}> {
  const result = await pool.query(
    `SELECT state, reps, stability::float as stability,
            difficulty::float as difficulty, readiness, flagged
     FROM learn_language.cards
     WHERE id = $1`,
    [cardId],
  );
  return result.rows[0];
}

/**
 * Every scheduling column of a card, as stored. Not in legacy's helpers: the
 * skip tests compare it before and after to prove nothing was graded.
 */
export async function getCardSchedulingFromDb(cardId: string): Promise<Record<string, unknown>> {
  const result = await pool.query(
    `SELECT state, due::text, stability::text, difficulty::text, elapsed_days, scheduled_days,
            learning_steps, reps, lapses, last_review::text
     FROM learn_language.cards
     WHERE id = $1`,
    [cardId],
  );
  return result.rows[0];
}
