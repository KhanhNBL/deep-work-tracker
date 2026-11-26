import type { SQLiteDatabase } from 'expo-sqlite';

// Each item = one version. Never edit old items, only append. See docs/data.md.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE focus_sessions (
    id            TEXT PRIMARY KEY,            -- UUID
    started_at    INTEGER NOT NULL,            -- epoch ms, UTC
    ended_at      INTEGER,                     -- NULL only while running
    planned_sec   INTEGER NOT NULL CHECK (planned_sec > 0),
    status        TEXT NOT NULL DEFAULT 'running'
                  CHECK (status IN ('running','completed','abandoned')),
    tz_offset_min INTEGER NOT NULL,            -- = -new Date().getTimezoneOffset()
    label         TEXT,
    CHECK ((status = 'running') = (ended_at IS NULL)),
    CHECK (ended_at IS NULL OR ended_at >= started_at)
  );
  CREATE INDEX idx_sessions_started_at ON focus_sessions(started_at);
  CREATE UNIQUE INDEX idx_one_running ON focus_sessions(status) WHERE status = 'running';

  CREATE VIEW v_sessions AS
  SELECT *,
    (ended_at - started_at) / 1000                                               AS duration_sec,
    date(started_at/1000 + tz_offset_min*60, 'unixepoch')                         AS local_date,
    CAST(strftime('%H', started_at/1000 + tz_offset_min*60, 'unixepoch') AS INT)  AS local_hour,
    CAST(strftime('%w', started_at/1000 + tz_offset_min*60, 'unixepoch') AS INT)  AS local_dow,
    (status = 'completed')                                                        AS is_completed
  FROM focus_sessions;
  `,
];

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let v = row?.user_version ?? 0; v < MIGRATIONS.length; v++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[v]);
      await db.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
