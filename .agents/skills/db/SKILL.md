---
name: db
description: Database schema and migrations for server/. Use when designing a data model, writing migrations, queries or models, regenerating schema.rs, or arranging test data in the database.
---

# Database schema

[`schema.sql`](schema.sql) is the schema (`learn_language`, PostgreSQL 18).

## Rules

- Follow `schema.sql` exactly: names, types, nullability, defaults, identities, checks, foreign keys, `ON DELETE` actions.
- A design names the tables it uses from `schema.sql`.
- Never rename, retype, drop or re-key anything.
- Keep the JSONB payload shapes and status strings as they are.
- New tables, columns or indexes only when a design needs them:
  - New columns are nullable or have a default.
  - Add them to `schema.sql` in the same PR.

## Migrations

- Create a table when the first change needs it.
- Every migration is idempotent:
  - `CREATE TABLE IF NOT EXISTS`, with the constraints and constraint names from `schema.sql`
  - `CREATE [UNIQUE] INDEX IF NOT EXISTS`
  - `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`
  - Foreign key inline if the referenced table exists
  - Otherwise the later migration adds it in a `DO` block that checks `pg_constraint` by name

## Diesel types

| PostgreSQL | Diesel | Rust |
| --- | --- | --- |
| `varchar`, `text` | `Varchar`, `Text` | `String` |
| `integer`, `bigint` | `Int4`, `Int8` | `i32`, `i64` |
| `real`, `double precision` | `Float4`, `Float8` | `f32`, `f64` |
| `numeric(10,6)` | `Numeric` | `bigdecimal::BigDecimal` |
| `boolean` | `Bool` | `bool` |
| `timestamp` | `Timestamp` | `chrono::NaiveDateTime` |
| `timestamptz` | `Timestamptz` | `chrono::DateTime<Utc>` |
| `uuid` | `Uuid` | `uuid::Uuid` |
| `jsonb` | `Jsonb` | Serde type via `serde_json::Value` |
| `bytea` | `Binary` | `Vec<u8>` |

- Enable a Diesel feature (`chrono`, `uuid`, `serde_json`, `numeric`) with the first column that needs it.
- Keyword columns (`cards.type`, `position`) get `#[sql_name]` from `print-schema`.
- Never edit `schema.rs` by hand.
