# Maze Solver — Frontend

React + Vite + TypeScript frontend for the AASTU SWENG5012 **Maze Solver**
project. Owned by **Meaza**.

The app ships with a **mock API mode enabled by default** so it runs
independently of the backend. Mock responses are static sample fixtures and are
clearly labelled in the UI; they are not measured performance results. No
pathfinding algorithm is implemented in TypeScript.

## Stack

| Package | Version |
| --- | --- |
| React / React DOM | 19.3.1 |
| Vite | 8.4.6 |
| TypeScript | 7.1.2 |
| Tailwind CSS | 4.3.5 (official `@tailwindcss/vite` plugin) |
| React Router | 7.18.8 |
| Axios | 1.23.0 |
| Lucide React | 1.98.0 |
| Vitest | 5.1.2 |
| Testing Library (React / jest-dom / user-event) | 16.3.3 / 8.0.0 / 14.6.15 |
| jsdom | 31.3.0 |

## Setup

Run from the `frontend/` directory:

```bash
npm install
cp .env.example .env
```

## Run

```bash
npm run dev
```

Open <http://localhost:5173>.

### Mock mode vs live backend

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_USE_MOCK_API` | mock unless the exact value `false` | `true` = static mock responses; `false` = call FastAPI |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Backend base URL including the `/api/v1` prefix |

To call the real backend, set in `frontend/.env`:

```dotenv
VITE_USE_MOCK_API=false
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

and start the backend from `backend/` with
`uvicorn app.main:app --reload --port 8000`.

> Current backend status: `health`, `algorithms`, `maze/generate`, and
> `maze/validate` work live. `algorithms/solve` and `performance/compare`
> return `501 not_implemented` until the four algorithms exist, so live-mode
> solving deliberately surfaces that error message in the UI.

In mock mode:

- "Generate maze" always returns the same fixed 11 × 11 sample maze.
- "Solve maze" returns a static fixture for the selected algorithm (precomputed
  paths/visited orders embedded as plain data).
- The comparison page returns static fixture results for all four algorithms.
- Timings and counts are illustrative, not measured, and are labelled
  "Mock" / "not measured" wherever shown.
- Click-to-edit walls is disabled so static fixtures never appear to match an
  edited maze. In live API mode the grid enables click-to-toggle-wall editing.

## Test and checks

```bash
npm test            # Vitest: 26 tests in 5 files
npm run typecheck   # tsc --noEmit
npm run build       # typecheck + production build
```

Backend-independent tests cover the API service mock adapter, routing, the
home page, solver flow, comparison flow, and maze grid rendering/interaction.

## Layout

```text
frontend/
├── src/
│   ├── components/
│   │   ├── layout/       # AppLayout, PageHeader, ApiStatusBadge, MockModeBanner
│   │   ├── maze/         # MazeGrid, MazeLegend
│   │   ├── controls/     # AlgorithmSelector
│   │   └── comparison/   # ComparisonTable, PerformanceChart
│   ├── pages/            # HomePage, SolverPage, ComparisonPage
│   ├── services/
│   │   ├── api.ts        # single API entry point (Axios + mock switch + errors)
│   │   ├── mockApi.ts    # mock adapter with artificial delay
│   │   └── mockData.ts   # static fixtures (clearly marked as mock)
│   ├── hooks/            # useMazeSolver, useComparison, useBackendHealth
│   ├── types/api.ts      # TypeScript mirror of docs/api-contract.md
│   ├── utils/            # algorithms metadata, formatting, grid overlay helpers
│   ├── test/setup.ts
│   ├── App.tsx           # AppRoutes (testable) + BrowserRouter wrapper
│   ├── main.tsx
│   ├── index.css         # @import "tailwindcss" + theme/base layers
│   └── vite-env.d.ts
├── public/favicon.svg
├── index.html
├── package.json
├── vite.config.ts        # react + tailwindcss plugins; Vitest config
├── tsconfig.json
├── .env.example
└── README.md
```

## API usage rules

- Components and hooks talk to the backend **only** through `src/services/api.ts`.
- `src/types/api.ts` mirrors `docs/api-contract.md`; update both together.
- Visualization components (`MazeGrid`, `ComparisonTable`, charts) are
  presentation-only and receive `SolveResponse`-shaped props.
- No pathfinding code belongs in this app, including in mocks.

## Notes for upcoming work (Meaza)

- Once Mahi's solve/compare endpoints stop returning `501`, run the app with
  `VITE_USE_MOCK_API=false` and verify overlays and stats against real results.
- The grid's wall-toggle callbacks are already wired in `useMazeSolver` but
  only enabled in live mode; verify them end-to-end during integration.
- Replace or supplement static mock fixtures with additional UI tests (error
  states, live-mode interactions) as integration progresses.
