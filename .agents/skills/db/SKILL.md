---
name: db
description: Learn Language's database schema, which every table, column, constraint and index in server/ must follow. Use when designing a change's data model, writing a Diesel migration, editing or regenerating schema.rs, writing queries or models, or arranging test data in the database. `schema.sql` holds the schema the production database already has, and this skill says how migrations reach it without breaking production data. Use it alongside `server-stack`, which covers Diesel and diesel-async usage.
---

# Database schema

[`schema.sql`](schema.sql) is the schema of the production database (`learn_language` schema in
PostgreSQL 18). Production already holds these tables and their data. The server takes them over,
so its data model follows `schema.sql` exactly: table, column, constraint and index names, column
types, nullability, defaults, identity columns, checks, foreign keys and their `ON DELETE` actions.
A change's design names the tables it uses from this file and doesn't invent its own.

## Rules

- Don't rename, retype, drop or re-key anything in `schema.sql`, and don't move data into other
  shapes. Existing rows must keep working, including JSONB columns (`cards.data`,
  `word_import_candidates.examples`, `content_items.descriptor` and `preparation`) and the strings
  stored in status-like columns.
- Only add a table, column or index when a design decides the product needs one that the schema
  lacks. An added column is nullable or has a default. Record the addition in `schema.sql` in the
  same pull request.
- `databasechangelog` and `databasechangeloglock` (Liquibase bookkeeping) are not part of the schema.
  Nothing reads them, and no migration creates or drops them.

## Migrations

Migrations must apply cleanly to an empty database (the test pod) and to production, where the
tables already exist. Each one therefore:

- creates a table the first time a change needs it, with
  `CREATE TABLE IF NOT EXISTS`, copying its columns and its primary key, unique and check
  constraints from `schema.sql`, with the same constraint names;
- creates its indexes with `CREATE INDEX IF NOT EXISTS` (or `CREATE UNIQUE INDEX IF NOT EXISTS`);
- adds a foreign key inline when the referenced table already exists. If the referenced table comes
  in a later migration, that later migration adds the key in a `DO` block that skips it when
  `pg_constraint` already has a constraint with that name;
- adds a new column with `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.

## Diesel types

`print-schema` (`server/diesel.toml`) maps the column types as follows:

| PostgreSQL | Diesel | Rust |
| --- | --- | --- |
| `character varying(n)`, `text` | `Varchar`, `Text` | `String` |
| `integer`, `bigint` | `Int4`, `Int8` | `i32`, `i64` |
| `real`, `double precision` | `Float4`, `Float8` | `f32`, `f64` |
| `numeric(10,6)` | `Numeric` | `bigdecimal::BigDecimal` |
| `boolean` | `Bool` | `bool` |
| `timestamp(6) without time zone` | `Timestamp` | `chrono::NaiveDateTime` |
| `timestamp with time zone` | `Timestamptz` | `chrono::DateTime<Utc>` |
| `uuid` | `Uuid` | `uuid::Uuid` |
| `jsonb` | `Jsonb` | a Serde type through `serde_json::Value` |
| `bytea` | `Binary` | `Vec<u8>` |

Enable a Diesel feature (`chrono`, `uuid`, `serde_json`, `numeric`) only when the first column that
needs it appears. Columns named after SQL keywords (`cards.type`, `position`) get a `#[sql_name]`
from `print-schema`. Keep its output and don't edit `schema.rs`.

## Refreshing `schema.sql`

If production changes outside this repository, re-extract the schema with the p07 repository's
`scripts/postgres_shell.sh`, which opens `psql` as the schema owner:

```bash
scripts/postgres_shell.sh learn-language < .agents/skills/db/extract-schema.sql
```

Run it from the p07 checkout, using the path to this repository's copy of `extract-schema.sql`.
Replace the statements in `schema.sql` with its output and keep the header comment.
