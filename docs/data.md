# Data

Source of truth for the exact SQL: [`src/shared/db/migrations.ts`](../src/shared/db/migrations.ts).
This file explains what the data means and which rules it must follow.

## Table `focus_sessions`

One row = one focus session.

| Column | Type | Meaning |
|---|---|---|
| `id` | TEXT | UUID from `expo-crypto`. |
| `started_at` | INTEGER | When the session started. Epoch ms, UTC. |
| `ended_at` | INTEGER, nullable | When it ended. `NULL` only while running. |
| `planned_sec` | INTEGER | Length the user chose, in seconds. |
| `status` | TEXT | `running`, `completed` or `abandoned`. |
| `tz_offset_min` | INTEGER | Device UTC offset at start, in minutes. Helsinki winter = `120`. |
| `label` | TEXT, nullable | Free text tag, e.g. "thesis". |

### Status meaning

- `running` - timer is live (also after the app was closed, see [D-004](decisions.md)).
- `completed` - the full `planned_sec` passed.
- `abandoned` - the user pressed Stop before the end.

## Rules the database enforces

1. `status` is one of the three values above.
2. `ended_at` is `NULL` if and only if `status = 'running'`.
3. `ended_at >= started_at`.
4. `planned_sec > 0`.
5. At most one `running` row at a time (partial unique index `idx_one_running`).

The TypeScript type `FocusSession` mirrors rule 2, so the compiler catches the same mistake earlier.

## View `v_sessions`

All analytics read this view. It adds derived columns so they are never stored twice.

| Column | Meaning |
|---|---|
| `duration_sec` | `ended_at - started_at`, in seconds. `NULL` while running. |
| `local_date` | `YYYY-MM-DD` in the user's local time at start. |
| `local_hour` | 0-23, local time at start. Used for "peak hours". |
| `local_dow` | 0-6, Sunday = 0. |
| `is_completed` | 1 if `completed`, else 0. Average it to get completion rate. |

A session that crosses midnight belongs to the day it started.

## Gotchas

- `new Date().getTimezoneOffset()` has the opposite sign. Helsinki returns `-120`.
  Always store `-new Date().getTimezoneOffset()`.
- Times are ms, durations are seconds. Convert at the edge, not in the middle.

## Migrations

- Version number lives in `PRAGMA user_version`.
- `MIGRATIONS` is an array. Item `n` upgrades the DB from version `n` to `n + 1`.
- To change the schema: append a new item. Never edit an old one.
- Each migration runs inside a transaction, so it fully succeeds or does nothing.
