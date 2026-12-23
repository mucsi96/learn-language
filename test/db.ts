// Node only: direct access to the test pod's PostgreSQL, for arranging and
// resetting state. Features add their arrangement helpers here, with the SQL
// of the legacy suite's test/utils.ts.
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
