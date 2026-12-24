// Node only: direct access to the test pod's PostgreSQL, for arranging and
// resetting state.
import pg from "pg";
import { pod } from "./pod.ts";

const pool = new pg.Pool({
  host: "localhost",
  port: pod.dbPort,
  database: "test",
  user: "postgres",
  password: "postgres",
});

/** Empties every app table, keeping Diesel's migration table. */
export async function resetState(): Promise<void> {
  const { rows } = await pool.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'learn_language'
       AND table_name <> '__diesel_schema_migrations'`,
  );
  if (rows.length > 0) {
    const tables = rows.map(({ table_name }) => `learn_language."${table_name}"`).join(", ");
    await pool.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
  }
}

/** A source as the tests arrange it: a JSON source with simple cards and the default study settings. */
export type SourceRow = { id: string; name: string; languageLevel: string };

/** Adds a JSON source with simple cards and the default study settings. */
export async function createSource({ id, name, languageLevel }: SourceRow): Promise<void> {
  await pool.query(
    `INSERT INTO learn_language.sources
       (id, name, source_type, card_types, language_level, typing_practice,
        card_limit, new_card_limit, new_card_introduction, ai_language)
     VALUES ($1, $2, 'JSON', 'SIMPLE', $3, false, 50, 50, 'DIRECT', 'HUNGARIAN')`,
    [id, name, languageLevel],
  );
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
};

/** The source with the identifier `id`, or `undefined` when there is none. */
export async function getSource(id: string): Promise<StoredSource | undefined> {
  const { rows } = await pool.query<StoredSource>(
    `SELECT id, name, source_type AS "sourceType", card_types AS "cardTypes",
            language_level AS "languageLevel", typing_practice AS "typingPractice",
            card_limit AS "cardLimit", new_card_limit AS "newCardLimit",
            new_card_introduction AS "newCardIntroduction", ai_language AS "aiLanguage"
     FROM learn_language.sources WHERE id = $1`,
    [id],
  );
  return rows[0];
}

/** The identifiers of every source, in ascending order. */
export async function sourceIds(): Promise<string[]> {
  const { rows } = await pool.query<{ id: string }>(
    `SELECT id FROM learn_language.sources ORDER BY id COLLATE "C"`,
  );
  return rows.map(({ id }) => id);
}
