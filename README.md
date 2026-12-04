# Deep Work Tracker

[![CI](https://github.com/KhanhNBL/deep-work-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/KhanhNBL/deep-work-tracker/actions/workflows/ci.yml)

An offline-first mobile app that times deep work sessions and, over time, shows when you focus best.

Built with React Native (Expo) as a learning and portfolio project, one layer at a time.

## Build steps

1. Data model and architecture
2. Timer and app lifecycle
3. Local storage tests and polish
4. Analytics dashboard

Current progress: see the Status section in [CLAUDE.md](CLAUDE.md).

## What it does today

- Pick a session length (25, 50 or 90 minutes) and start.
- The timer keeps running when you leave or close the app. Only Stop ends a session early.
- A local notification tells you when the time is up, even if the app is closed.

## Stack

- Expo SDK 58 (managed), expo-router, TypeScript strict
- SQLite (`expo-sqlite`) as the source of truth
- Zustand as a small UI cache
- `expo-notifications` for local notifications

## How it is built

- MVVM, organised by feature: View → ViewModel → Service → SQLite. See [docs/architecture.md](docs/architecture.md).
- Time is stored as timestamps, never counted with ticks, so the timer survives the app being frozen or killed. See [docs/state-and-lifecycle.md](docs/state-and-lifecycle.md).
- The database enforces its own rules (one running session at most, `ended_at` set only when finished). See [docs/data.md](docs/data.md).
- Every design choice and its reason is logged in [docs/decisions.md](docs/decisions.md).

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone.

Checks:

```bash
npx tsc --noEmit
npx expo lint
```

## License

[MIT](LICENSE)
