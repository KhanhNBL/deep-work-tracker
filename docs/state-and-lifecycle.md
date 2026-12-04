# State and lifecycle (Step 2)

How the timer stays correct when the app is backgrounded, frozen or killed.
Status: implemented. All hand tests below pass on a phone (Expo Go).

## Core ideas

1. **The database is the source of truth. Zustand is a cache for the UI.**
   The OS can kill the app at any time and wipe memory. The DB on disk survives.
   Every decision (finished? abandoned?) is based on the DB row.
2. **Never count seconds. Recompute from timestamps.**
   iOS freezes JS in the background, so `setInterval` stops. The interval only triggers a re-render
   every second; each render computes `remainingMs = startedAt + plannedSec*1000 - Date.now()`.
3. **One function, `syncFromDb()`, handles launch, return from background, and crash recovery.**
   It runs on mount and whenever `AppState` changes to `active`.
4. **The phone rings, not the app.** On Start we schedule a local notification for the planned end.
   Its identifier is the session id, so Stop can cancel it even after the app was killed and reopened.

## `syncFromDb()`

1. Read the `running` row (at most one exists, see [data.md](data.md)).
2. None → idle state (show duration picker).
3. Exists and `now >= plannedEnd` → mark `completed` with `ended_at = started_at + planned_sec*1000`
   (the planned end, not the reopen time). Show the done state.
4. Exists and not finished → put it in the store, timer continues.

## User actions

| Action | Effect |
|---|---|
| Start(plannedSec) | Ask notification permission (first time). Insert `running` row. Put session in store. Schedule notification at planned end with identifier = session id. A second tap while a start is in progress is ignored. |
| Timer reaches 0 while app is open | Same as step 3 of `syncFromDb()`. |
| Stop before end | Mark `abandoned` with `ended_at = now`. Cancel notification by session id. Clear store. |
| Leave the app | Nothing. Session keeps running ([D-004](decisions.md)). |

## Scenarios to test by hand

| Scenario | Expected |
|---|---|
| Watch the 1-min session to the end | Timer hits 0, row becomes `completed`. |
| Start 1 min, switch to Safari for 2 min, come back | Notification fired at 1 min. On return, row is `completed`. |
| Start 25 min, kill the app, reopen after 5 min | Timer continues at about 20:00. |
| Start, press Stop | Row is `abandoned`, notification cancelled (does not fire). |

## Durations

Presets 25 / 50 / 90 min. Plus a 1-min preset shown only when `__DEV__` is true ([D-013](decisions.md)).

## Files to create

| File | Job |
|---|---|
| `src/features/focus/services/focusSessionRepo.ts` | All SQL for sessions: `getRunning`, `insertRunning`, `markCompleted`, `markAbandoned`. Takes `db` as first param. Maps snake_case rows to the `FocusSession` model. |
| `src/features/focus/services/focusNotifications.ts` | `ensurePermission`, `scheduleEnd(sessionId, atMs)`, `cancelEnd(sessionId)`. |
| `src/features/focus/viewModels/focusStore.ts` | Zustand: `activeSession: RunningSession \| null` and its setter. Nothing else. |
| `src/features/focus/viewModels/useFocusViewModel.ts` | `start`, `stop`, `syncFromDb`, AppState listener, 1 s re-render tick, derived `remainingMs`. |
| `src/features/focus/views/FocusView.tsx` | Duration picker when idle, countdown + Stop when running. No logic. |
| `src/app/index.tsx` | Renders `FocusView`. Nothing else. |

Install first: `npx expo install zustand expo-notifications` (local notifications work in Expo Go).

## Out of scope (v1)

- The user changing the phone clock during a session.
- Push (remote) notifications.
