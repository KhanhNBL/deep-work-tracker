import type { SQLiteDatabase } from 'expo-sqlite';
import type { RunningSession } from '@/features/focus/models/FocusSession';

type RunningRow = {
  id: string;
  started_at: number;
  planned_sec: number;
  tz_offset_min: number;
  label: string | null;
};

export async function getRunning(db: SQLiteDatabase): Promise<RunningSession | null> {
  const row = await db.getFirstAsync<RunningRow>(
    `SELECT id, started_at, planned_sec, tz_offset_min, label
     FROM focus_sessions WHERE status = 'running'`,
  );
  if (!row) return null;
  return {
    id: row.id,
    startedAt: row.started_at,
    plannedSec: row.planned_sec,
    tzOffsetMin: row.tz_offset_min,
    label: row.label,
    status: 'running',
    endedAt: null,
  };
}

export async function insertRunning(db: SQLiteDatabase, s: RunningSession): Promise<void> {
  await db.runAsync(
    `INSERT INTO focus_sessions (id, started_at, planned_sec, status, tz_offset_min, label)
     VALUES (?, ?, ?, 'running', ?, ?)`,
    s.id, s.startedAt, s.plannedSec, s.tzOffsetMin, s.label,
  );
}

// `AND status = 'running'` makes both updates safe to run twice (e.g. tick and app-return at the same moment).
export async function markCompleted(db: SQLiteDatabase, id: string, endedAt: number): Promise<void> {
  await db.runAsync(
    `UPDATE focus_sessions SET status = 'completed', ended_at = ? WHERE id = ? AND status = 'running'`,
    endedAt, id,
  );
}

export async function markAbandoned(db: SQLiteDatabase, id: string, endedAt: number): Promise<void> {
  await db.runAsync(
    `UPDATE focus_sessions SET status = 'abandoned', ended_at = ? WHERE id = ? AND status = 'running'`,
    endedAt, id,
  );
}
