---
name: db
description: Learn Language's database schema, which every table, column, constraint and index in server/ must follow. Use when designing a change's data model, writing a Diesel migration, editing or regenerating schema.rs, writing queries or models, or arranging test data in the database. `schema.sql` defines the complete schema, and this skill says how migrations build it. Use it alongside `server-stack`, which covers Diesel and diesel-async usage.
---

# Database schema

[`schema.sql`](schema.sql) defines the database (`learn_language` schema, PostgreSQL 18). The data
model follows it exactly: table, column, constraint and index names, column types, nullability,
defaults, identity columns, checks, foreign keys and their `ON DELETE` actions. A change's design
names the tables it uses from this file and doesn't invent its own.

## Rules

- Don't rename, retype, drop or re-key anything in `schema.sql`. That includes the JSONB columns
  (`cards.data`, `word_import_candidates.examples`, `content_items.descriptor` and `preparation`)
  and the strings stored in status-like columns.
- Only add a table, column or index when a design decides the product needs one that the schema
  lacks. An added column is nullable or has a default. Record the addition in `schema.sql` in the
  same pull request.

## Migrations

A migration creates a table the first time a change needs it, so the schema grows feature by
feature. Every migration is idempotent:

- create tables with `CREATE TABLE IF NOT EXISTS`, copying the columns and the primary key, unique
  and check constraints from `schema.sql`, with the same constraint names;
- create indexes with `CREATE INDEX IF NOT EXISTS` (or `CREATE UNIQUE INDEX IF NOT EXISTS`);
- add a foreign key inline when the referenced table already exists. If the referenced table comes
  in a later migration, that later migration adds the key in a `DO` block that skips it when
  `pg_constraint` already has a constraint with that name;
- add new columns with `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.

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
