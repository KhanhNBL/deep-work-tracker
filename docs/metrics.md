# Metrics

Single source of truth for what each analytics number means and how it is computed.
Columns come from `v_sessions` ([data.md](data.md#view-v_sessions)). Choices are logged in [decisions.md](decisions.md).

Status: defined, not coded yet.

## Common rules

These apply to every metric below. A session that passes all of them is a **counted session**.

1. Read `v_sessions` only, never `focus_sessions`.
2. Exclude `status = 'running'`. It has no end yet.
3. Exclude mis-taps: `status = 'abandoned' AND duration_sec < 60` ([D-020](decisions.md)).
4. Dates and hours are `local_date` / `local_hour`: local time where and when the session **started**.
5. "Last 7 days" = `:today` and the 6 days before it, by `local_date`. "Last 30 days" = `:today` and the 29 days before. Rolling, not calendar week ([D-022](decisions.md)).
6. SQL never calls `'now'`. The caller passes `:today` as `YYYY-MM-DD`, so tests can pin the date.
   `:today` is the device's current local date, computed the same way as `local_date`
   (epoch seconds + current offset in minutes × 60, then take the UTC date).
7. SQL returns seconds. Seconds become minutes only when shown (`Math.round(sec / 60)`).

Every query below repeats the same filter:

```sql
status IN ('completed', 'abandoned')
AND NOT (status = 'abandoned' AND duration_sec < 60)
AND local_date BETWEEN date(:today, '-6 days') AND :today   -- '-29 days' for 30-day metrics
```

`date(:today, '-6 days')` is date arithmetic on the given value, not a clock read.

### Edge cases shared by all metrics

- **Session crosses midnight** (23:30 → 00:30): all 60 minutes count on the start day ([data.md](data.md#view-v_sessions)).
- **Time zone change**: each session uses its own `tz_offset_min`, so it keeps the local date and hour it had where it was started. A 09:00 session in Tokyo stays at hour 9 after flying home.
- **Daylight saving**: same mechanism. 09:00 in summer and 09:00 in winter are both hour 9.
- **Session dated after `:today`**: possible after flying west (started in Tokyo on the 2nd, now it is still the 1st at home). It falls outside the window until `:today` catches up. Accepted: rare and self-healing.
- **Completed duration**: a completed session ends at its planned end, so its `duration_sec` = `planned_sec`.

## Focus time (last 7 days)

**Definition.** Total seconds of counted sessions in the last 7 days. Completed and abandoned both count ([D-019](decisions.md)).

**Why.** The headline number: how much deep work happened this week. Stopping early does not erase the time already spent focused.

```sql
SELECT COALESCE(SUM(duration_sec), 0) AS focus_sec
FROM v_sessions
WHERE status IN ('completed', 'abandoned')
  AND NOT (status = 'abandoned' AND duration_sec < 60)
  AND local_date BETWEEN date(:today, '-6 days') AND :today;
```

**Edge cases.**
- No sessions: `SUM` is `NULL`, `COALESCE` makes it `0`.

## Completion rate (last 7 days)

**Definition.** `completed / (completed + abandoned)` over counted sessions in the last 7 days. Shown as `"-"` when there are 0 sessions.

**Why.** Focus time says how much; completion rate says how often a planned session was finished. Mis-taps are excluded so one accidental tap does not drag the rate down.

```sql
SELECT COALESCE(SUM(is_completed), 0) AS completed,
       COUNT(*)                      AS total
FROM v_sessions
WHERE status IN ('completed', 'abandoned')
  AND NOT (status = 'abandoned' AND duration_sec < 60)
  AND local_date BETWEEN date(:today, '-6 days') AND :today;
```

Division happens in TypeScript: `total === 0 ? '-' : Math.round(100 * completed / total) + '%'`.

**Edge cases.**
- 0 sessions: `"-"`, never `0%` (no data is not the same as failing every session) and never `NaN`.
- Returning both counts, not a ratio, keeps divide-by-zero out of SQL and lets the UI show "5 / 7" later if wanted.

## Daily trend (last 7 days)

**Definition.** Focus seconds per `local_date` for the last 7 days, oldest first. Always 7 points; a day with no sessions is `0`.

**Why.** Shows consistency: one big day and six empty days look different from steady daily work, even with the same total.

```sql
SELECT local_date, SUM(duration_sec) AS focus_sec
FROM v_sessions
WHERE status IN ('completed', 'abandoned')
  AND NOT (status = 'abandoned' AND duration_sec < 60)
  AND local_date BETWEEN date(:today, '-6 days') AND :today
GROUP BY local_date
ORDER BY local_date;
```

SQL returns only days that have sessions. A pure TS function takes `(today, rows)` and returns all 7 days, filling missing ones with `0`. Pure, so it is unit-tested without a database.

**Edge cases.**
- Empty days: filled with `0` in TS, not in SQL (no calendar table or recursive CTE).
- Stepping back one day in TS: do it on the `YYYY-MM-DD` string as a UTC date, never with local `Date` math, which can skip or repeat a day around daylight saving.
- Rounding: each bar is rounded on its own, so bars may not add up exactly to Focus time. Off by at most a few minutes; accepted.

## Peak hours (last 30 days)

**Definition.** Focus seconds and session count per `local_hour` (0-23) for the last 30 days. Always 24 points; an hour with no sessions is `0`.
The **best hour** is the hour with the most focus seconds among hours with **at least 3 sessions** ([D-021](decisions.md)). Tie: the earlier hour. If no hour has 3 sessions, no hour is marked.

**Why.** The app's promise: show when you focus best. 30 days gives enough sessions per hour; the 3-session minimum stops one long session from defining "best".

```sql
SELECT local_hour, SUM(duration_sec) AS focus_sec, COUNT(*) AS sessions
FROM v_sessions
WHERE status IN ('completed', 'abandoned')
  AND NOT (status = 'abandoned' AND duration_sec < 60)
  AND local_date BETWEEN date(:today, '-29 days') AND :today
GROUP BY local_hour
ORDER BY local_hour;
```

Filling the 24 hours and picking the best hour happen in TS, in the same pure style as the daily trend.

**Edge cases.**
- A session counts in the hour it **started**: 08:50-09:40 is all hour 8. Accepted: splitting across hours adds complexity for little insight.
- The hour with the most minutes may not be the best hour: 1 × 120 min at 23:00 vs 4 × 25 min at 09:00 → best is 09:00, because 23:00 has only 1 session.

## Empty state

**Definition.** If there are fewer than 3 counted sessions in the last 30 days, show `Cần thêm vài phiên để có insight` instead of the two charts (daily trend and peak hours). Focus time and completion rate still show (`0` and `"-"` when empty).

**Why.** Charts built on 1-2 sessions look like insight but are noise.

```sql
SELECT COUNT(*) AS sessions
FROM v_sessions
WHERE status IN ('completed', 'abandoned')
  AND NOT (status = 'abandoned' AND duration_sec < 60)
  AND local_date BETWEEN date(:today, '-29 days') AND :today;
```

**Edge cases.**
- Mis-taps do not count toward the 3, so 3 accidental taps never unlock the charts.
- A running session does not count until it ends.
