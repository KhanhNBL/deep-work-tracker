# Decisions

Short log of what we chose and why. Newest at the bottom. Change a decision by adding a new entry, not by editing the old one.

| ID | Date | Decision | Why | Revisit when |
|---|---|---|---|---|
| D-001 | 2026-11-20 | Expo managed workflow + TypeScript strict | Runs on iOS and Android from one codebase. Strict types catch mistakes before runtime. | Need a native module Expo can't provide |
| D-002 | 2026-11-20 | MVVM, feature folders, expo-router in `src/app/` | Layers are visible in folder names. Features change without touching each other. | - |
| D-003 | 2026-11-20 | No pause | Deep work means one unbroken block. Simpler data: duration = end - start. | Users ask for it repeatedly |
| D-004 | 2026-11-20 | Leaving the app does not cancel the session. Only Stop does. | Locking the phone to read on paper is still deep work. | Data shows long "sessions" that were clearly not focus |
| D-005 | 2026-11-20 | Track time with timestamps, not a ticking counter | Counters stop when the app is backgrounded or killed. On relaunch: before the planned end → resume; after it → mark `completed` with `ended_at = started_at + planned_sec*1000`. | - |
| D-006 | 2026-11-20 | SQLite for sessions. No MMKV. | Analytics needs `GROUP BY` and date math. MMKV is key-value only and needs a native build. | Need fast key-value settings storage |
| D-007 | 2026-11-20 | Zustand for UI and timer state. No TanStack Query. | TanStack Query manages server data. v1 has no server. | A backend is added |
| D-008 | 2026-11-20 | No SecureStore in v1 | Offline app has no token or secret to protect. | Login, sync or API keys are added |
| D-009 | 2026-11-20 | UUID primary keys | Rows stay unique if sync is added later. Costs almost nothing now. | - |
| D-010 | 2026-11-20 | Derived values live in the `v_sessions` view, not in columns | Stored copies can drift from the source. One fact, one place. | A query becomes too slow on real data |
| D-011 | 2026-11-20 | Store `tz_offset_min` per session | "Peak hour" must use local time at the moment of the session, also when travelling. | - |
| D-012 | 2026-11-20 | Docs split into one file per responsibility, indexed by `CLAUDE.md` | Easy for humans and AI tools to find the one right place. | - |
| D-013 | 2026-11-26 | Duration presets 25 / 50 / 90 min, plus a 1-min preset only in `__DEV__` | Presets keep the UI simple. The 1-min preset makes testing notifications and completion fast. | Users ask for custom lengths |
| D-014 | 2026-11-26 | DB is the source of truth; Zustand only caches it. One `syncFromDb()` runs on launch and on `AppState` → `active` | Memory is wiped when the OS kills the app; the DB survives. One function covers launch, return and crash recovery. | - |
| D-015 | 2026-11-26 | Notification identifier = session id | Stop can cancel the right notification even after a restart, with nothing extra to store. | - |
| D-016 | 2026-11-26 | No `setNotificationHandler`, no exact-alarm permission. Android gets one channel `focus`, created before the permission ask. | Default handler already shows the banner, also in the foreground. Android 13+ shows no permission prompt without a channel. Without exact alarms Android may deliver the "done" notification a bit late; the DB result is still exact. | Users report late notifications on Android |
| D-017 | 2026-11-26 | Test services and migrations with Jest against Node's built-in SQLite (`node:sqlite`, in memory), behind a small adapter shaped like expo-sqlite. No mocks. Tests may query the DB directly to check what was stored. | Real SQL runs, so wrong SQL, CHECKs and the one-running index are caught. No native test dependency to install. | A service needs an expo-sqlite feature the adapter does not cover |
| D-018 | 2026-12-04 | GitHub Actions CI on every push and PR: `npm ci`, `tsc`, `expo lint`, `npm test`, on Node 26 | Catches type, lint and test failures before merge, not on the phone. Node 26 matches local and has `node:sqlite` (D-017). | CI gets slow, or we add EAS builds |
| D-019 | 2026-12-04 | Abandoned sessions count toward focus time ([metrics.md](metrics.md)) | Stopping early does not erase time already spent focused. Completion rate shows the quitting separately. | Users say focus time feels inflated |
| D-020 | 2026-12-04 | Abandoned sessions under 60 s are mis-taps, excluded from every metric | A tap followed by Stop is not focus, and would drag completion rate down. | Real sessions under a minute appear, or mis-taps last longer than 60 s |
| D-021 | 2026-12-04 | Best hour = most focus time among hours with >= 3 sessions in the last 30 days; none if no hour qualifies | One long session should not define "when you focus best". | New users rarely see a best hour |
| D-022 | 2026-12-04 | Rolling 7 days (today + 6 before), not calendar week | Always 7 full bars; Monday does not show an almost empty week; no week-start locale question. | Users ask for weekly goals or reports |
