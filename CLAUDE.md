# Deep Work Tracker

Offline-first app that tracks deep work sessions and shows when you focus best.
React Native (Expo SDK 58, managed) + TypeScript strict. Portfolio project, built one layer at a time.

## Status (update this section at the end of every step)

- Step 1 Data & architecture: DONE. App runs in Expo Go, `migrations.ts` creates the DB on launch.
- Step 2 Timer & lifecycle: DONE. All 4 hand-test scenarios pass on a phone (Expo Go). Design: [docs/state-and-lifecycle.md](docs/state-and-lifecycle.md).
- Step 3 Local storage (repo tests, polish): DONE. 9 Jest tests pass against real SQLite ([D-017](docs/decisions.md)), CI runs them on every push and PR ([D-018](docs/decisions.md)). Double-tap Start guard passes on a phone.
- Step 4 Analytics dashboard: METRICS DEFINED, not coded. Definitions and SQL: [docs/metrics.md](docs/metrics.md).

Next action: plan the Step 4 code (queries, view model, dashboard) from [docs/metrics.md](docs/metrics.md). Explain the plan first and wait for confirmation.

## How we work

- The user is learning mobile engineering (background: product analytics). Teach, don't just generate.
- Build order: 1 Data & architecture → 2 Timer & lifecycle → 3 Local storage → 4 Analytics.
- Before writing code for a step: explain the reasoning in plain language with everyday examples, then wait for confirmation.
- After writing code: explain each file briefly (what it does, why it lives there).
- Smallest change that fully solves the task. No code "for later".
- Every new decision gets a line in [docs/decisions.md](docs/decisions.md).
- Never force-push.

## Hard rules

1. Dependency direction: View → ViewModel → Service → SQLite. Views never import `expo-sqlite`.
2. `src/app/` holds routes only. No logic there.
3. All SQL lives in `src/features/*/services/`. Analytics reads `v_sessions`, never the raw table.
4. Time is stored as epoch ms (UTC). Elapsed time = `Date.now() - startedAt`. Never count timer ticks.
5. The database is the source of truth. Zustand is only a cache for the UI.
6. Migrations are append-only. Never edit a migration that has already run on a device.
7. One fact, one place. Docs link to each other instead of copying.
8. Create a folder only when a real file needs it.

## Docs

| File | Owns |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Layers, folders, what goes where |
| [docs/data.md](docs/data.md) | Database meaning, invariants, migrations |
| [docs/state-and-lifecycle.md](docs/state-and-lifecycle.md) | Timer, Zustand, AppState, notifications (Step 2) |
| [docs/metrics.md](docs/metrics.md) | Analytics metric definitions, filters and SQL (Step 4) |
| [docs/decisions.md](docs/decisions.md) | What we chose, why, and when to revisit |

Coming later: `conventions.md`.

Expo-specific rules from the template (read before touching any Expo API): @AGENTS.md

## Gotchas already hit

- Expo SDK 58 template puts routes in `src/app/`, and `@/` maps to `./src/` (import `@/shared/...`, not `@/src/shared/...`).
- Expo Go needs the same Expo account signed in on the phone and in the CLI (`npx expo login`).
- Do not run `npm audit fix --force`: it can break SDK-matched versions.
- Lint rule `react-hooks/set-state-in-effect` flags an async function that calls `setState` when it is called straight from an effect body, even after an `await`. Call `setState` inside a `.then` or a listener/interval callback instead.
- Lint rule `import/namespace` wrongly reports `Notifications.AndroidImportance` as missing. Use a named import: `import { AndroidImportance } from 'expo-notifications'`.

## Commands

```bash
npx expo start          # run; scan QR with Expo Go (same Wi-Fi, same Expo account)
npx tsc --noEmit        # type check
npx expo lint           # lint
npm test                # Jest, services and migrations on in-memory SQLite
npx expo install <pkg>  # add packages (never npm install for Expo libs)
```
