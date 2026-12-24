---
name: db
description: Database schema. Use when designing a data model, writing a migration or query, or seeding test data.
---

# Database schema

[`schema.sql`](schema.sql) is the contract. Every table, column, constraint and index comes from it verbatim: names, types, nullability, defaults, keys and `ON DELETE` actions.

## Designing a change

- Name the `schema.sql` tables the change uses.
- Keep every existing definition, JSONB shape and status string as written.
- When the product needs something new, add it to `schema.sql` in the same PR. A new column is nullable or has a default.

## Writing a migration

Done when the migration runs cleanly both on an empty database and on one that already has its tables.

- Create a table in the first change that uses it.
- `CREATE TABLE IF NOT EXISTS`, with constraints named as in `schema.sql`.
- `CREATE [UNIQUE] INDEX IF NOT EXISTS` and `ADD COLUMN IF NOT EXISTS`.
- Write a foreign key inline when its referenced table exists. Otherwise the migration that creates the referenced table adds it, in a `DO` block guarded by a `pg_constraint` lookup on the name.
