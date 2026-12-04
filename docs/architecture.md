# Architecture

MVVM, organised by feature. Each feature owns its own models, services, view models and views.

## Layers

| Layer | Folder | Job | Must not |
|---|---|---|---|
| View | `views/` | Draw the screen. Pass taps to the view model. | Contain business rules. Import SQLite. |
| ViewModel | `viewModels/` | Hold screen state (Zustand), turn user intent into actions, react to app lifecycle. Exposed as a `useXViewModel()` hook. | Write SQL. Know about pixels or styles. |
| Model | `models/` | Types and pure functions (no I/O). | Read or write anything. |
| Service | `services/` | Talk to the outside world: SQLite, notifications. Receives `db` as a parameter so it can be tested. | Hold UI state. |

Arrows only point one way:

```
View ──► ViewModel ──► Service ──► SQLite
   └──────────┴──────────┴──► Model (types, used by everyone)
```

## Example flow: user taps Start

1. `FocusView` calls `vm.start(plannedSec)`.
2. `useFocusViewModel` checks state, then calls `focusSessionRepo.insertRunning(db, session)`.
3. The repo writes one row with `status = 'running'`.
4. The view model saves `startedAt` in `focusStore` and schedules the "time's up" notification.
5. `FocusView` re-renders from the store. Remaining time is computed from `startedAt`, not counted.

## Folder structure

B1–B4 = the build step where the file is created.

```
deep-work-tracker/
├── CLAUDE.md                                   B1
├── docs/                                       one file per responsibility
├── src/
│   ├── app/                                    expo-router, routes only
│   │   ├── _layout.tsx                         B1  SQLiteProvider + migrations
│   │   ├── index.tsx                           B2  → FocusView
│   │   └── analytics.tsx                       B4  → AnalyticsView
│   ├── features/
│   │   ├── focus/
│   │   │   ├── models/FocusSession.ts          B1
│   │   │   ├── services/focusSessionRepo.ts    B2  only place with SQL for sessions
│   │   │   ├── services/focusSessionRepo.test.ts B3
│   │   │   ├── services/focusNotifications.ts  B2
│   │   │   ├── viewModels/focusStore.ts        B2  Zustand
│   │   │   ├── viewModels/useFocusViewModel.ts B2  incl. AppState handling
│   │   │   └── views/FocusView.tsx             B2
│   │   └── analytics/
│   │       ├── services/analyticsQueries.ts    B4  reads v_sessions only
│   │       ├── viewModels/useAnalyticsViewModel.ts B4
│   │       └── views/AnalyticsView.tsx         B4
│   └── shared/
│       └── db/
│           ├── migrations.ts                   B1
│           ├── migrations.test.ts              B3  migrations + v_sessions
│           └── openTestDb.ts                   B3  test-only in-memory DB (D-017)
├── assets/
├── app.json
├── package.json
└── tsconfig.json
```

## Where does it go?

| Thing | Place |
|---|---|
| A new screen | Route in `src/app/`, real screen in `features/<x>/views/` |
| A SQL query | `features/<x>/services/` |
| A type used by one feature | `features/<x>/models/` |
| Code used by 2+ features | `src/shared/` (only once it is actually shared) |
| A test | Next to the file it tests: `name.test.ts` |
| Mapping DB rows (snake_case) to models (camelCase) | Inside the repo, nowhere else |
