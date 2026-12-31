# Maze Solver — System Architecture

**Course:** AASTU SWENG5012 — Advanced Algorithms and Problem Solving
**Team:** Mahi (backend & algorithms) · Meaza (frontend & visualization)
**Status:** backend pathfinding + comparison implemented (2026-12-31); frontend
runs on mock mode pending live integration by Meaza.

---

## 1. Purpose and design goals

Maze Solver is a monorepo with two independently runnable applications:

1. **FastAPI backend** (`backend/`, owned by Mahi) that validates/generates
   mazes, implements four pathfinding algorithms from scratch, and measures
   their performance.
2. **React SPA** (`frontend/`, owned by Meaza) that presents the maze, lets a
   user choose an algorithm, visualizes visited cells and the final path, and
   compares algorithms.

The overriding engineering goal is **loose coupling**: Mahi can build and test
the backend without the frontend, Meaza can build and test the frontend
without the backend, and integration happens over a documented HTTP contract
rather than shared source code.

### Non-goals for this project

No database, authentication, Docker, Redis, message queue, or other
infrastructure. No external pathfinding library. No pathfinding implementation
in TypeScript. No over-engineering.

---

## 2. High-level architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Browser (http://localhost:5173)                                      │
│                                                                      │
│  React pages: HomePage · SolverPage · ComparisonPage                 │
│        │                                                             │
│  Components: AppLayout · MazeGrid · AlgorithmSelector ·             │
│              ComparisonTable · PerformanceChart                      │
│        │ props/state (presentation only — no pathfinding)            │
│  Hooks: useMazeSolver · useComparison · useBackendHealth             │
│        │                                                             │
│  services/api.ts  ── single communication boundary ──┐               │
│        │                                             │               │
│        ├── VITE_USE_MOCK_API !== "false" ──► mockApi.ts + mockData.ts│
│        │                                     (static fixtures)      │
│        │                                             │               │
│        └── live mode ── Axios ───────────────────────┼──────┐        │
└──────────────────────────────────────────────────────┼──────┼────────┘
                                                       │      │
                              HTTP/JSON over /api/v1   │      │
                              CORS allowed origins     ▼      ▼
┌──────────────────────────────────────────────────────────────────────┐
│ FastAPI backend (http://localhost:8000)                              │
│                                                                      │
│  app/main.py        CORS middleware · exception handlers · routers   │
│        │                                                             │
│  app/api/routes/    health.py · maze.py · algorithms.py ·            │
│                     performance.py                                   │
│        │                                                             │
│  app/services/      maze_service.py · performance_service.py         │
│        │                                                             │
│  app/algorithms/    pure Python: bfs.py · dfs.py · dijkstra.py ·     │
│                     astar.py  (no FastAPI/Pydantic imports)          │
│                                                                      │
│  app/models/        Pydantic request/response schemas                │
│  app/core/          config.py (env settings) · errors.py (envelope)  │
└──────────────────────────────────────────────────────────────────────┘
```

### Request flow: solve

1. `SolverPage` state lives in `useMazeSolver`; clicking **Solve maze** calls
   `solveMaze({ maze, algorithm })` from `services/api.ts`.
2. In live mode, Axios sends `POST {VITE_API_BASE_URL}/algorithms/solve`.
3. FastAPI validates the body against `SolveRequest`/`MazeSpec`; invalid input
   becomes a `422` error envelope.
4. `algorithms.py` looks up the pure function in `ALGORITHM_REGISTRY`, times
   only the call with `time.perf_counter()`, and converts `AlgorithmResult`
   into `SolveResponse`. The four implementations live in
   `app/algorithms/{bfs,dfs,dijkstra,astar}.py` and return real results.
5. `MazeGrid` receives `result` as a prop and paints visited cells and the
   final path. It does not know how the result was computed.

Steps 1–4 are live on the backend and verified via HTTP and the frontend API
client in live mode. The frontend defaults to mock mode until Meaza integrates
and browser-tests the live path.

### Request flow: comparison

1. `ComparisonPage` calls `useComparison.run()`, which first calls
   `generateMaze()` and then `comparePerformance({ maze, algorithms, runs })`.
2. Backend `performance_service.compare_algorithms` runs each selected
   algorithm `runs` times on fresh copies of the grid, averages wall-clock
   time, and returns one shared-contract result per algorithm; ties go to
   request order.
3. `ComparisonTable` and three `PerformanceChart` components render the
   response. The backend now returns real measured comparison responses; mock
   mode in the frontend still returns clearly labelled sample fixtures until
   Meaza completes live verification.

---

## 3. Repository layout and ownership

```text
maze-solver/
├── backend/                    ← MAHI owns everything here
│   ├── app/
│   │   ├── main.py
│   │   ├── api/routes/{health,maze,algorithms,performance}.py
│   │   ├── core/{config,errors}.py
│   │   ├── models/{common,maze,algorithm}.py
│   │   ├── algorithms/{base,bfs,dfs,dijkstra,astar}.py
│   │   ├── services/{maze_service,performance_service}.py
│   │   └── utils/
│   ├── tests/
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── .env.example
│   └── README.md
├── frontend/                   ← MEAZA owns everything here
│   ├── src/
│   │   ├── components/{layout,maze,controls,comparison}/
│   │   ├── pages/{HomePage,SolverPage,ComparisonPage}.tsx
│   │   ├── services/{api,mockApi,mockData}.ts
│   │   ├── hooks/{useMazeSolver,useComparison,useBackendHealth}.ts
│   │   ├── types/api.ts
│   │   ├── utils/{algorithms,format,maze}.ts
│   │   ├── test/setup.ts
│   │   ├── App.tsx · main.tsx · index.css · vite-env.d.ts
│   ├── public/favicon.svg
│   ├── index.html
│   ├── package.json · vite.config.ts · tsconfig.json
│   ├── .env.example
│   └── README.md
├── docs/                       ← shared contract & design (reviewed by both)
│   ├── architecture.md         ← this document
│   ├── api-contract.md         ← single source of truth for HTTP
│   └── algorithm-design.md
├── PROGRESS.md                 ← single source of truth for project progress
├── README.md
└── .gitignore
```

Small additions beyond the original sketch (`health.py`, `common.py`,
`errors.py`, `base.py`, `mockApi.ts`, `mockData.ts`, `hooks/`,
`utils/`) keep responsibilities separated without adding infrastructure.

---

## 4. Backend architecture (Mahi)

### Layers and dependency rule

```text
api/routes  ──►  services  ──►  algorithms (pure stdlib)
     │                │
     └────────►  models (Pydantic)
core/ used by main + routes (config, error envelope)
```

- **Routes** are thin HTTP adapters: validate via Pydantic models, call a
  service or algorithm registry, return a response model. No algorithm logic.
- **Models** define the external contract (request/response) and enforce maze
  invariants (`MazeSpec`). `ALGORITHM_CATALOG` holds theoretical metadata only.
- **Services** hold use-case logic that is not HTTP: maze generation,
  validation statistics, and (later) performance comparison. They have no
  FastAPI imports.
- **Algorithms** are pure functions
  `(grid, start, end) -> AlgorithmResult` using only the standard library.
  They never import FastAPI, Pydantic, or route code. This keeps them unit
  testable, benchmarkable, and independent of the web layer.
- **Core** holds environment-driven `Settings` (`pydantic-settings`) and
  exception handlers that normalise every error to
  `{"error": {"code", "message", "details"?}}`.

### Maze generation (implemented)

`maze_service.generate_maze` uses randomized depth-first carving on the
even-coordinate cell lattice with a dedicated `random.Random(seed)` instance.
It produces a connected, acyclic (perfect) maze with start `(0,0)` and end
`(rows-1, cols-1)`. It is not a pathfinding algorithm and does not call one.

### Error handling

- `RequestValidationError` → `422 validation_error` with field-level details.
- `NotImplementedError` → `501 not_implemented`; the handler is reserved for
  future unimplemented features, and no current endpoint raises it.
- `StarletteHTTPException` → status-specific code (`not_found`,
  `method_not_allowed`, ...).
- Any unexpected exception → `500 internal_error` (logged; no internals leaked).
- CORS preflight/response headers are handled by FastAPI's `CORSMiddleware`
  using `CORS_ORIGINS`.

### Algorithm execution boundary and comparison

The solve route looks up the function in `ALGORITHM_REGISTRY`, times only the
function call with `perf_counter`, then builds `SolveResponse` from the
`AlgorithmResult` dataclass. BFS, DFS, Dijkstra, and A* are implemented in
pure standard-library Python with no FastAPI/Pydantic imports and no grid
mutation; the route, schema, and frontend contract stayed unchanged.

`performance_service.compare_algorithms` follows the same boundary: for each
selected algorithm and each of `runs` iterations it copies the grid before
starting the timer, runs the pure function, accumulates wall-clock time, and
reports the mean in `execution_time_ms`. Deterministic output fields come
from the same runs; `fastest_algorithm` is chosen by lowest mean time with
request-order tie-breaking. See `docs/algorithm-design.md` for the algorithms
and `docs/api-contract.md` for the exact semantics.

---

## 5. Frontend architecture (Meaza)

### Layers

```text
pages/          route-level composition & user flows
components/     reusable presentation (grid, controls, table, charts, layout)
hooks/          page state & side effects (generate/solve/reset/compare/health)
services/       API boundary (api.ts → Axios or mockApi.ts)
types/          contract types mirroring docs/api-contract.md
utils/          presentation metadata, formatting, overlay lookup helpers
```

- **`services/api.ts` is the only module that knows about the backend.** It
  owns `API_BASE_URL`, the mock switch, the Axios instance, response parsing,
  and `ApiError` normalisation. Components import typed functions such as
  `solveMaze` and never touch Axios or `mockApi.ts` directly.
- **Hooks** own async state, loading flags, and stale-response protection
  (`useMazeSolver` increments an operation id); pages stay declarative.
- **Components** are presentation-only. `MazeGrid` maps backend coordinates to
  colours and labels; `ComparisonTable` and `PerformanceChart` only format
  `SolveResponse[]`. No pathfinding exists in TypeScript.
- **Mock mode** is the default so the app runs standalone. `mockApi.ts` delays
  briefly to mimic a network call and clones static fixtures from
  `mockData.ts`; every surface labels mock values as illustrative/not measured.
  In mock mode wall editing is disabled so static fixture paths cannot appear
  to match an edited maze.

### Routing and layout

`App.tsx` exports `AppRoutes` (a `<Routes>` table) separately from the default
`App` (which wraps it in `BrowserRouter`). This lets tests mount `AppRoutes`
inside `MemoryRouter`. `AppLayout` provides the sticky header (brand, primary
nav: Home / Solver / Comparison, API status badge) and footer, with
`<Outlet />` for pages. Unknown paths redirect to `/`.

### Design system

Tailwind CSS 4 via the official `@tailwindcss/vite` plugin, imported with
`@import "tailwindcss"` in `src/index.css` and configured with `@theme`.
Visual language: light `slate-50` background, white cards with subtle borders
and shadows, rounded corners, blue primary buttons, yellow start, green
destination/final path, blue visited cells, red walls. System font stack for
clean, Google-inspired typography without external font requests.

### API status indicator

`ApiStatusBadge` uses `useBackendHealth`, which calls `getHealth()` on mount.
It shows `Mock API`, `API connected` (live), or `API offline`, making the
integration state visible and exercising the health endpoint from the UI.

---

## 6. Loose-coupling guarantees

| # | Requirement | How it is satisfied |
| --- | --- | --- |
| 1 | Mahi works inside `backend/` | All Python code, tests, env example, README inside `backend/` |
| 2 | Meaza works inside `frontend/` | All React/TS code, tests, env example, README inside `frontend/` |
| 3 | Neither needs to edit the other's implementation files | Cross-boundary agreement is `docs/api-contract.md`; frontend has its own types |
| 4 | API contract documented before dependent implementation | `docs/api-contract.md` defines all six endpoints, schemas, metrics, errors |
| 5 | Frontend works independently with mocks | Mock mode default; `npm run dev` needs no backend |
| 6 | Backend works independently without frontend | `pytest` and `uvicorn` need no frontend; Swagger UI is the client |
| 7 | Algorithms independent of routes | `app/algorithms/*` imports only stdlib + `base.py`; routes import registry |
| 8 | Visualization independent of backend internals | Components receive `SolveResponse`-shaped props; no backend imports |
| 9 | API communication centralised | Only `frontend/src/services/api.ts` talks HTTP / selects mock |
| 10 | Avoid unnecessary shared modules | No shared code package; `docs/` is the only shared surface, plus root README/PROGRESS |
| 11 | Shared changes limited to contract/docs | `.env.example` files are per-app; contract/types kept aligned explicitly |
| 12 | Both apps independently runnable | Separate dependency manifests, servers, envs, test suites |

---

## 7. Configuration

| App | Variable | Default | Effect |
| --- | --- | --- | --- |
| backend | `APP_NAME` | `Maze Solver API` | Service name |
| backend | `APP_VERSION` | `0.1.0` | API version |
| backend | `DEBUG` | `false` | Debug flag |
| backend | `API_V1_PREFIX` | `/api/v1` | Route prefix |
| backend | `CORS_ORIGINS` | `["http://localhost:5173","http://127.0.0.1:5173"]` | JSON list of browser origins allowed to call the API |
| frontend | `VITE_USE_MOCK_API` | mock unless exactly `false` | Select static mock adapter vs Axios |
| frontend | `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Backend base URL |

Copy the per-app `.env.example` files to `.env`; real `.env` files are ignored
by git.

---

## 8. Testing strategy

| Area | Tooling | Current coverage | Planned |
| --- | --- | --- | --- |
| Backend | pytest + FastAPI TestClient | **108 tests**: health, Swagger/OpenAPI route registration, CORS preflight/simple, error envelopes, maze validate (valid + 12 invalid cases), maze generate (shape, connectivity/perfect-tree invariant, seed determinism, validation), algorithm catalog, pure algorithm tests for all four (path validity, optimality on loopy/generated mazes, DFS suboptimality, no-path, adjacent, start==end, determinism, no mutation, canonical discovery order), real solve responses, compare defaults/order/runs/no-path/422, performance service mean/tie-break/fresh-copy tests, Manhattan heuristic, `AlgorithmResult` defaults | Broader benchmark suite and experimental result collection in Milestone 4; live browser checks after frontend integration |
| Frontend | Vitest + Testing Library + jsdom | 26 tests (unchanged): mock API contract/service (13), routing/navigation (4), solver flow (3), comparison flow (2), MazeGrid rendering/overlay/interaction (4) | Live-mode error-state coverage, additional grid interaction tests, optional browser E2E during integration |
| Manual/integration | Live servers | Verified: backend uvicorn + Swagger + health; Vite dev server; Tailwind build; CORS preflight; frontend API client in live mode against running uvicorn for all six endpoints (health, catalog, generate, validate, real solve for all four algorithms, real compare) and error mapping; live solve/compare verified with `curl` | Full browser integration once Meaza switches frontend live mode; Milestone 4 experiments |

Frontend tests never require the backend. Backend tests never require Node or
the frontend.

---

## 9. Git workflow

| Branch | Owner | Purpose |
| --- | --- | --- |
| `develop` | Shared | Integration branch; foundation lives here |
| `feature/backend` | Mahi | Backend + algorithm work |
| `feature/frontend` | Meaza | Frontend + visualization work |

Rules: work only on your own feature branch; open pull requests into
`develop`; never commit directly to the other developer's branch; avoid
unnecessary edits to shared files (docs/contract changes are reviewed and
documented together). `feature/backend` and `feature/frontend` start from the
same foundation commit.

---

## 10. Evolution plan

1. **Mahi (done):** BFS/DFS/Dijkstra/A* implemented from scratch; solve
   returns real results; `performance_service.compare_algorithms` implemented
   with mean-over-runs timing and request-order tie-break; backend unit,
   endpoint, and performance tests added (108 passing) and live endpoints
   verified. Handoff to Meaza is ready.
2. **Meaza (next):** keep mock mode for standalone UI work; switch to live
   mode, verify overlays and stats against real results, validate wall editing
   end-to-end, add live-mode error-state tests, and update frontend docs/tests.
3. **Shared:** review contract/docs and backend PR, browser integration,
   collect actual experimental results in Milestone 4, compare algorithms,
   complete report/slides/five-minute demo. Contract changes always follow the
   checklist in `docs/api-contract.md` section 8.
