import type { SQLiteDatabase } from 'expo-sqlite';
import type { RunningSession } from '@/features/focus/models/FocusSession';
import { getRunning, insertRunning, markAbandoned, markCompleted } from '@/features/focus/services/focusSessionRepo';
import { openTestDb } from '@/shared/db/openTestDb';

const session: RunningSession = {
  id: 'session-a',
  startedAt: 1_000_000,
  plannedSec: 60,
  tzOffsetMin: 120,
  label: null,
  status: 'running',
  endedAt: null,
};

function storedRow(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<{ status: string; ended_at: number | null }>(
    'SELECT status, ended_at FROM focus_sessions WHERE id = ?',
    id,
  );
}

let db: SQLiteDatabase;

beforeEach(async () => {
  db = await openTestDb();
});

test('getRunning returns null when nothing is running', async () => {
  expect(await getRunning(db)).toBeNull();
});

test('a session read back is the same session that was inserted', async () => {
  await insertRunning(db, session);

  expect(await getRunning(db)).toEqual(session);
});

test('markCompleted stores the end time and ends the running session', async () => {
  await insertRunning(db, session);

  await markCompleted(db, session.id, 1_060_000);

  expect(await storedRow(db, session.id)).toEqual({ status: 'completed', ended_at: 1_060_000 });
  expect(await getRunning(db)).toBeNull();
});

test('markAbandoned stores the stop time and ends the running session', async () => {
  await insertRunning(db, session);

  await markAbandoned(db, session.id, 1_030_000);

  expect(await storedRow(db, session.id)).toEqual({ status: 'abandoned', ended_at: 1_030_000 });
  expect(await getRunning(db)).toBeNull();
});

test('when Stop and completion race, the first one wins and is not overwritten', async () => {
  await insertRunning(db, session);

  await markAbandoned(db, session.id, 1_030_000);
  await markCompleted(db, session.id, 1_060_000);

  expect(await storedRow(db, session.id)).toEqual({ status: 'abandoned', ended_at: 1_030_000 });
});

test('the database refuses a second running session', async () => {
  await insertRunning(db, session);

  await expect(insertRunning(db, { ...session, id: 'session-b' })).rejects.toThrow(/UNIQUE/);
});
