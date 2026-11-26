export type SessionStatus = 'running' | 'completed' | 'abandoned';

type Base = {
  id: string;
  startedAt: number; // epoch ms, UTC
  plannedSec: number;
  tzOffsetMin: number;
  label: string | null;
};

// Mirrors the DB CHECK: running <=> endedAt is null
export type FocusSession =
  | (Base & { status: 'running'; endedAt: null })
  | (Base & { status: 'completed' | 'abandoned'; endedAt: number });

export type RunningSession = Extract<FocusSession, { status: 'running' }>;

export function plannedEndMs(s: FocusSession): number {
  return s.startedAt + s.plannedSec * 1000;
}
