import type { SQLiteDatabase } from 'expo-sqlite';
import { migrateDbIfNeeded } from '@/shared/db/migrations';
import { openTestDb } from '@/shared/db/openTestDb';

let db: SQLiteDatabase;

beforeEach(async () => {
  db = await openTestDb();
});

test('running the migrations again on an up-to-date database changes nothing', async () => {
  const before = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');

  await migrateDbIfNeeded(db);

  expect(await db.getFirstAsync('PRAGMA user_version')).toEqual(before);
});

test('the database refuses a finished session without an end time', async () => {
  await expect(
    db.runAsync(
      `INSERT INTO focus_sessions (id, started_at, ended_at, planned_sec, status, tz_offset_min)
       VALUES ('x', 0, NULL, 60, 'completed', 0)`,
    ),
  ).rejects.toThrow(/CHECK/);
});

test('v_sessions puts a session on the local date and hour it started', async () => {
  // 22:30 UTC on Thu 1 Jan 2026 is 00:30 on Fri 2 Jan in Helsinki (UTC+2).
  const startedAt = Date.UTC(2026, 0, 1, 22, 30);
  await db.runAsync(
    `INSERT INTO focus_sessions (id, started_at, ended_at, planned_sec, status, tz_offset_min)
     VALUES ('x', ?, ?, 1500, 'completed', 120)`,
    startedAt,
    startedAt + 1500 * 1000,
  );

  const row = await db.getFirstAsync(
    'SELECT duration_sec, local_date, local_hour, local_dow, is_completed FROM v_sessions',
  );

  expect(row).toEqual({
    duration_sec: 1500,
    local_date: '2026-01-02',
    local_hour: 0,
    local_dow: 5,
    is_completed: 1,
  });
});
