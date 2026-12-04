import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { plannedEndMs, type RunningSession } from '@/features/focus/models/FocusSession';
import { getRunning, insertRunning, markAbandoned, markCompleted } from '@/features/focus/services/focusSessionRepo';
import { cancelEnd, ensurePermission, scheduleEnd } from '@/features/focus/services/focusNotifications';
import { useFocusStore } from '@/features/focus/viewModels/focusStore';

const PRESETS_SEC = [...(__DEV__ ? [60] : []), 25 * 60, 50 * 60, 90 * 60];

export function useFocusViewModel() {
  const db = useSQLiteContext();
  const activeSession = useFocusStore((s) => s.activeSession);
  const setActiveSession = useFocusStore((s) => s.setActiveSession);
  const [justFinished, setJustFinished] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const starting = useRef(false);

  const syncFromDb = useCallback(
    () =>
      getRunning(db).then(async (running) => {
        const t = Date.now();
        if (running && t >= plannedEndMs(running)) {
          await markCompleted(db, running.id, plannedEndMs(running));
          setActiveSession(null);
          setJustFinished(true);
          return;
        }
        setNow(t);
        setActiveSession(running);
      }),
    [db, setActiveSession],
  );

  useEffect(() => {
    syncFromDb();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncFromDb();
    });
    return () => sub.remove();
  }, [syncFromDb]);

  useEffect(() => {
    if (!activeSession) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= plannedEndMs(activeSession)) syncFromDb();
    }, 1000);
    return () => clearInterval(id);
  }, [activeSession, syncFromDb]);

  const remainingMs = activeSession ? Math.max(0, plannedEndMs(activeSession) - now) : 0;

  async function start(plannedSec: number) {
    // A ref, not state: a second tap can arrive before React re-renders.
    if (starting.current) return;
    starting.current = true;
    try {
      await ensurePermission();
      const session: RunningSession = {
        id: randomUUID(),
        startedAt: Date.now(),
        plannedSec,
        tzOffsetMin: -new Date().getTimezoneOffset(),
        label: null,
        status: 'running',
        endedAt: null,
      };
      await insertRunning(db, session);
      setJustFinished(false);
      setNow(session.startedAt);
      setActiveSession(session);
      await scheduleEnd(session.id, plannedEndMs(session));
    } finally {
      starting.current = false;
    }
  }

  async function stop() {
    if (!activeSession) return;
    await markAbandoned(db, activeSession.id, Date.now());
    await cancelEnd(activeSession.id);
    setActiveSession(null);
  }

  return { activeSession, remainingMs, justFinished, presetsSec: PRESETS_SEC, start, stop };
}
