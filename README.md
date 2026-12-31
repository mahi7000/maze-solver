# Maze Solver

A full-stack university project for **Addis Ababa Science and Technology
University (AASTU)** — **SWENG5012: Advanced Algorithms and Problem Solving**.

**Team:** Mahi (backend & algorithms) · Meaza (frontend & visualization)

Maze Solver generates and validates mazes, visualizes search, and compares four
classical pathfinding algorithms — **BFS, DFS, Dijkstra, and A\*** — implemented
from scratch in Python.

> **Project status — backend Milestone 2 complete; frontend live integration pending.**
> The backend foundation, API contract, frontend pages, mock API, tests, and
> documentation are in place. The four pathfinding algorithms (BFS, DFS,
> Dijkstra, A\*) and real performance comparison are implemented from scratch
> and tested; all six API endpoints are live (`POST /api/v1/algorithms/solve`
> and `POST /api/v1/performance/compare` return real measured results). The
> frontend still defaults to clearly labelled static mock data until Meaza
> completes live-mode integration and browser verification. See
> [`PROGRESS.md`](PROGRESS.md) for the full task board.

---

## Tech stack

### Backend (`backend/`)

| Package | Version |
| --- | --- |
| Python | 3.11+ (verified with 3.14.4) |
| FastAPI | 0.170.9 |
| Uvicorn | 0.58.0 |
| Pydantic | 2.14.4 |
| pydantic-settings | 2.16.4 |
| pytest | 9.2.0 |
| httpx | 0.29.0 (test client transport) |

### Frontend (`frontend/`)

| Package | Version |
| --- | --- |
| React / React DOM | 19.3.1 |
| Vite | 8.4.6 |
| TypeScript | 7.1.2 |
| Tailwind CSS | 4.3.5 via official `@tailwindcss/vite` |
| React Router | 7.18.8 |
| Axios | 1.23.0 |
| Lucide React | 1.98.0 |
| Vitest | 5.1.2 |
| Testing Library / jsdom | 16.3.3, 8.0.0, 14.6.15 / 31.3.0 |

No database, authentication, Docker, Redis, or external pathfinding libraries.
No pathfinding code exists in TypeScript.

---

## Project structure

```text
maze-solver/
├── backend/                      # Mahi — FastAPI app, algorithms, tests
│   ├── app/
│   │   ├── main.py               # create_app(), CORS, routers, error handlers
│   │   ├── api/routes/           # health.py, maze.py, algorithms.py, performance.py
│   │   ├── core/                 # config.py, errors.py
│   │   ├── models/               # common.py, maze.py, algorithm.py
│   │   ├── algorithms/           # base.py + bfs.py, dfs.py, dijkstra.py, astar.py
│   │   ├── services/             # maze_service.py, performance_service.py
│   │   └── utils/
│   ├── tests/                    # 108 tests
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── .env.example
│   └── README.md
├── frontend/                     # Meaza — React SPA, mocks, tests
│   ├── src/
│   │   ├── components/           # layout/, maze/, controls/, comparison/
│   │   ├── pages/                # HomePage.tsx, SolverPage.tsx, ComparisonPage.tsx
│   │   ├── services/             # api.ts, mockApi.ts, mockData.ts
│   │   ├── hooks/                # useMazeSolver.ts, useComparison.ts, useBackendHealth.ts
│   │   ├── types/api.ts          # TypeScript mirror of the API contract
│   │   ├── utils/                # algorithms.ts, format.ts, maze.ts
│   │   ├── test/setup.ts
│   │   ├── App.tsx · main.tsx · index.css · vite-env.d.ts
│   ├── public/favicon.svg
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── .env.example
│   └── README.md
├── docs/
│   ├── architecture.md           # System design, ownership, loose coupling
│   ├── api-contract.md           # Endpoints, schemas, error contract, semantics
│   └── algorithm-design.md       # Interfaces, data structures, complexity, test plan
├── PROGRESS.md                   # Single source of truth for project progress
├── README.md
└── .gitignore
```

---

## Quick start

Both applications are independently runnable. Open two terminals.

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # optional; defaults work without it
uvicorn app.main:app --reload --port 8000
```

- API root: <http://localhost:8000/api/v1>
- Health: <http://localhost:8000/api/v1/health>
- Swagger UI: <http://localhost:8000/docs>
- ReDoc: <http://localhost:8000/redoc>

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env               # optional; mock mode is the default
npm run dev
```

Open <http://localhost:5173>.

By default `VITE_USE_MOCK_API=true`: the app uses static sample fixtures and
needs no backend. To call the real backend, set in `frontend/.env`:

```dotenv
VITE_USE_MOCK_API=false
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

All six backend endpoints are implemented, so live mode can call real solve
and comparison results (verified through the frontend API client and live
HTTP). The frontend still defaults to mock mode, and its live-mode UI
integration / browser verification is Meaza's next step. Mock timings remain
illustrative placeholders and are labelled as such.

---

## Testing

### Backend

```bash
cd backend
source .venv/bin/activate
pytest
```

Verified baseline: **108 passed**, 1 Starlette `httpx` deprecation warning.
Tests cover health/OpenAPI/CORS/error envelopes, maze validation (valid +
invalid cases), deterministic generation and connectivity/perfect-tree
invariants, the algorithm catalog, pure algorithm behavior for all four
algorithms (valid paths, optimality, DFS suboptimality, no-path, adjacent,
`start == end`, determinism, no grid mutation, generated mazes), real solve
responses and validation errors, comparison endpoint contracts/validation,
and performance service semantics (mean over runs, request-order tie-break,
fresh grid copy per run).

### Frontend

```bash
cd frontend
npm test            # Vitest: 26 tests in 5 files
npm run typecheck   # tsc --noEmit
npm run build       # typecheck + production build (Tailwind 4 compiled)
```

Verified baseline: **26 passed**, typecheck passes, build succeeds. Tests run
without the backend and cover the mock API service, routing/navigation, solver
flow, comparison flow, and maze grid rendering/interaction.

---

## API overview

Base URL: `/api/v1`. Full request/response schemas, error envelope, and metric
definitions are in [`docs/api-contract.md`](docs/api-contract.md).

| Method | Endpoint | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Implemented | Service health check |
| `GET` | `/api/v1/algorithms` | Implemented | Four algorithms with theoretical metadata |
| `POST` | `/api/v1/maze/generate` | Implemented | Random perfect maze (odd dimensions 5..101, optional seed) |
| `POST` | `/api/v1/maze/validate` | Implemented | Validate `MazeSpec`; return cell statistics |
| `POST` | `/api/v1/algorithms/solve` | Implemented | Solve with one of four algorithms; returns measured `execution_time_ms` |
| `POST` | `/api/v1/performance/compare` | Implemented | Run selected algorithms on one maze; mean measured time over `runs` |

Maze representation:

```json
{
  "grid": [
    [0, 0, 1, 0],
    [1, 0, 1, 0],
    [0, 0, 0, 0],
    [0, 1, 1, 0]
  ],
  "start": [0, 0],
  "end": [3, 3]
}
```

`0` = walkable, `1` = wall; coordinates are `[row, column]` (zero-based);
movement is four-directional only.

Every error uses one envelope:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "details": [{ "field": "maze", "message": "...", "type": "value_error" }]
  }
}
```

Backend performance values are produced only by actual timed runs (no caching
or hard-coded timings in the backend). Frontend mock timings are illustrative
placeholders and are labelled as such; experimental results are still to be
collected systematically in Milestone 4.

---

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — system architecture, layers,
  data flow, loose-coupling guarantees, testing strategy, Git workflow
- [`docs/api-contract.md`](docs/api-contract.md) — endpoints, request/response
  schemas, error handling, metric definitions, contract change checklist
- [`docs/algorithm-design.md`](docs/algorithm-design.md) — algorithm interfaces,
  data structures, procedures, complexity analysis, fairness, test and
  measurement plans
- [`PROGRESS.md`](PROGRESS.md) — project overview, ownership, milestones,
  blockers and dependencies, change log
- [`backend/README.md`](backend/README.md) · [`frontend/README.md`](frontend/README.md)

---

## Ownership and Git workflow

| Area | Owner |
| --- | --- |
| `backend/` — API, models, maze services, BFS/DFS/Dijkstra/A\*, backend tests | **Mahi** |
| `frontend/` — pages, components, styling, visualization, mock API, frontend tests | **Meaza** |
| `docs/`, API contract, integration, evaluation, report, slides, demo | **Shared** |

| Branch | Owner | Purpose |
| --- | --- | --- |
| `develop` | Shared | Integration branch (foundation commit) |
| `feature/backend` | Mahi | Backend + algorithms work |
| `feature/frontend` | Meaza | Frontend + visualization work |

Work on your own feature branch and open pull requests into `develop`. Do not
commit directly to the other developer's branch. Contract changes start in
`docs/api-contract.md`, then propagate to backend models, frontend types, and
tests with notification to the other developer.

---

## Configuration reference

| App | Variable | Default | Purpose |
| --- | --- | --- | --- |
| backend | `APP_NAME` | `Maze Solver API` | Service name / OpenAPI title |
| backend | `APP_VERSION` | `0.1.0` | API version |
| backend | `DEBUG` | `false` | Debug flag |
| backend | `API_V1_PREFIX` | `/api/v1` | Versioned route prefix |
| backend | `CORS_ORIGINS` | `["http://localhost:5173","http://127.0.0.1:5173"]` | Allowed frontend origins (JSON list) |
| frontend | `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Backend base URL |
| frontend | `VITE_USE_MOCK_API` | mock unless exactly `false` | Static mock adapter vs live backend |

---

## Remaining work at a glance

1. **Mahi (backend Milestone 2 — complete):** BFS, DFS, Dijkstra, A\*
   implemented from scratch; real solve/compare results; algorithm and
   performance tests; docs updated. Handoff to Meaza is ready.
2. **Meaza (integration — next):** switch to live mode, verify visualization
   and wall editing against real results in a browser, add live-mode
   error-state tests, and update frontend docs (including the stale `501`
   note in `frontend/README.md`).
3. **Shared (Milestones 3–5):** joint contract/docs review, browser
   integration testing, collect actual experimental results across maze
   configurations, compare performance, complete report, slides, screenshots,
   five-minute demonstration, and final submission.

Full task-level detail, dependencies, and blockers are tracked in
[`PROGRESS.md`](PROGRESS.md).
