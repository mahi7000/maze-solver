# Maze Solver — Project Progress

> Single source of truth for project progress. Update after meaningful changes.
> Never mark unfinished work as completed. Do not overwrite the other
> developer's progress. Record blockers and dependencies as they appear.

**Last updated:** 2026-12-31
**Current phase:** Milestone 1 complete; Milestone 2 backend complete
(algorithms, solve, compare, tests, docs). Frontend live-mode integration and
browser verification remain with Meaza; shared review and Milestone 4
experimental results are pending.

---

## Project Overview

| Item | Value |
| --- | --- |
| Project title | **Maze Solver** |
| University | Addis Ababa Science and Technology University (AASTU) |
| Course | **SWENG5012 — Advanced Algorithms and Problem Solving** |
| Team members | **Mahi** — backend & algorithms · **Meaza** — frontend & visualization |
| Repository | Monorepo with independent `backend/` and `frontend/` applications |
| Backend stack | Python 3.11+ (verified on 3.14.4), FastAPI 0.170.9, Uvicorn 0.58.0, Pydantic 2.14.4, pydantic-settings 2.16.4, pytest 9.2.0, httpx 0.29.0 |
| Frontend stack | React 19.3.1, Vite 8.4.6, TypeScript 7.1.2, Tailwind CSS 4.3.5 (`@tailwindcss/vite`), React Router 7.18.8, Axios 1.23.0, Lucide React 1.98.0, Vitest 5.1.2, Testing Library, jsdom |
| Scope constraints | No databases, auth, Docker, Redis; no external pathfinding libraries; no pathfinding in TypeScript |
| Current branch | `feature/backend` (Mahi backend work; foundation commit on `develop`) |

### Branch ownership

| Branch | Owner | Purpose |
| --- | --- | --- |
| `develop` | Shared integration | Integration branch; foundation commit lives here |
| `feature/backend` | Mahi | Backend, algorithm, and backend test work |
| `feature/frontend` | Meaza | Frontend, visualization, and frontend test work |

Rules: work only on your own feature branch; merge into `develop` through pull
requests; never commit directly to the other developer's branch.

### Checkbox legend

- `[x]` completed and verified
- `[ ]` not started or still in progress (status notes explain which)
- **Owner** tags: `(Mahi)`, `(Meaza)`, `(Shared)`
- **Depends on** tags point to other tasks or blocker IDs (`B1`…`B6`)

---

## Developer Ownership

### Mahi — Backend and Algorithms (`backend/`)

| # | Responsibility | Status | Notes |
| --- | --- | --- | --- |
| 1 | Set up FastAPI | **Done** | `app/main.py` `create_app()`, versioned router, OpenAPI/Swagger |
| 2 | Configure CORS, API versioning, error handling | **Done** | `CORS_ORIGINS` setting; `/api/v1` prefix; consistent `{"error": {...}}` envelope tested |
| 3 | Define Pydantic models | **Done** | `models/common.py`, `models/maze.py`, `models/algorithm.py` |
| 4 | Implement maze representation and validation | **Done** | `MazeSpec` invariants; `POST /maze/validate`; tests cover valid maze, 12 invalid cases, and a missing field |
| 5 | Implement random maze generation | **Done** | Randomized DFS carving → perfect maze; `POST /maze/generate`; seedable; connectivity/tree tests |
| 6 | Implement BFS from scratch | **Done** | `algorithms/bfs.py`: `deque` FIFO frontier, discovery-order visited list, parent pointers, canonical directions; optimal on unweighted grids; unit-tested |
| 7 | Implement DFS from scratch | **Done** | `algorithms/dfs.py`: explicit LIFO stack, reverse-push canonical order, visited set, parent pointers; not optimal; unit-tested on loopy grid |
| 8 | Implement Dijkstra from scratch | **Done** | `algorithms/dijkstra.py`: `heapq`, distance map, deterministic counter, closed set for lazy entries; unit-tested shortest paths |
| 9 | Implement A\* from scratch | **Done** | `algorithms/astar.py`: `heapq` on `(f, g, counter, node)`, Manhattan heuristic, g-scores, closed set; unit-tested optimal paths |
| 10 | Implement algorithm execution endpoints | **Done** | `POST /api/v1/algorithms/solve` returns real `SolveResponse` for all four algorithms with measured `execution_time_ms` (only the algorithm call timed); live-verified |
| 11 | Implement performance measurement | **Done** | `POST /api/v1/performance/compare` uses `performance_service.compare_algorithms`: fresh grid copy per run, mean wall-clock time over `runs`, request-order tie-break, real results only; live-verified |
| 12 | Write backend tests | **Done** | **108 passed** (`test_pathfinding.py`, `test_algorithms.py`, `test_performance.py`, existing maze/health suites); algorithm correctness, contract, comparison semantics, timing service tests |
| 13 | Document algorithm design and complexity | **Done (implementation status updated)** | `docs/algorithm-design.md` documents implemented algorithms, complexity, test coverage, and measurement protocol; `docs/api-contract.md`, `backend/README.md`, root README updated. Final experimental analysis is shared Milestone 4 work |

**Do not use external pathfinding libraries.** (No such dependency exists.)

### Meaza — Frontend and Visualization (`frontend/`)

| # | Responsibility | Status | Notes |
| --- | --- | --- | --- |
| 1 | Set up React, Vite, TypeScript | **Done** | Vite 8 + React 19 + TS 7; `npm run dev`, `npm run build`, `npm run typecheck` verified |
| 2 | Configure Tailwind CSS 4 | **Done** | Official `@tailwindcss/vite` plugin; `@import "tailwindcss"` + `@theme`; compiled CSS verified in production build |
| 3 | Configure React Router | **Done** | `BrowserRouter` + testable `AppRoutes`; routes `/`, `/solver`, `/comparison`; unknown → `/`; header nav |
| 4 | Build landing page | **Done** | Project title, description, AASTU/course badge, 4 algorithm cards, team, CTAs |
| 5 | Build maze solver page | **Done (initial)** | Grid card, algorithm/control sidebar, status + stats panel; backend solve endpoint is now live; live UI verification pending |
| 6 | Build interactive maze grid | **Done (initial)** | Presentation-only `MazeGrid` with cell labels; click-to-toggle callback wired in live mode; disabled in mock mode to avoid mismatched static fixtures. End-to-end live check still pending (backend ready) |
| 7 | Implement algorithm selection controls | **Done** | Accessible radio-group `AlgorithmSelector` with labels/taglines |
| 8 | Implement maze generation and reset controls | **Done** | Generate (11×11), Solve, Reset with loading/disabled states; request-id guard against stale responses |
| 9 | Visualize visited cells and final path | **Done against mock** | Rendered from `SolveResponse` overlay with legend (yellow start, green destination/path, blue visited, red walls); real-backend visual verification still pending (backend ready) |
| 10 | Build algorithm comparison page | **Done (initial, mock/empty state)** | Empty state + run action + results view; backend compare endpoint is now live; live UI verification pending |
| 11 | Implement performance charts and comparison tables | **Done (presentation)** | `ComparisonTable` + dependency-free `PerformanceChart` for execution time, visited nodes, path length; live-mode `Fastest` badge added (hidden in mock mode); static mock data clearly labelled; browser check pending |
| 12 | Integrate the documented API | **In progress / partial** | Single `services/api.ts` with Axios + mock switch + typed errors + contract types; zero drift verified against `backend/app/models/algorithm.py`; live-mode client verified for all six endpoints including real solve/compare and blocked/422 cases; browser UI verification still pending (B4/B5) |
| 13 | Implement frontend testing | **In progress** | Added `api.live.test.ts` (8 tests, passing in `--environment node` with `api.test.ts` 13/13 = 21 passed), `SolverPage.live.test.tsx`, and `ComparisonPage.live.test.tsx`; typecheck and build pass. Full jsdom run on this machine blocked by Node `v22.12.0` vs `undici@8.14.1` (**B6**); browser E2E pending (**B4**) |

**Do not implement pathfinding algorithms in TypeScript.** The mock adapter
returns static fixtures only; no pathfinding code exists in `frontend/src`.

### Shared Responsibilities

| # | Responsibility | Status | Notes |
| --- | --- | --- | --- |
| 1 | Review architecture and API contract | **Drafted, joint review pending** | `docs/architecture.md`, `docs/api-contract.md`, `docs/algorithm-design.md` exist; both developers still need to review/approve (`[ ]` below) |
| 2 | Integrate frontend and backend | **Backend ready; frontend live/browser integration pending** | CORS, env base URL, mock switch, live error mapping, and live API client calls to all six endpoints verified; Meaza still needs to verify Solver/Comparison pages in live mode in a browser |
| 3 | Test the complete application | **Not started** | Backend (108 tests) and frontend (26 tests) suites pass independently; full browser E2E pending frontend live integration |
| 4 | Collect actual experimental results | **Done** | Reproducible script `results/run_benchmarks.py` ran all 4 algorithms (`runs=10`) across 8 cases; raw outputs in `results/benchmark_results.{json,csv}` |
| 5 | Compare algorithm performance | **Done** | Documented in `results/evaluation_summary.md` with measured tables, trends, and complexity comparison (separate from mock data) |
| 6 | Prepare academic report | **Not started** | Depends on evaluation results, screenshots, and final integration |
| 7 | Prepare presentation slides | **Not started** | Depends on report/results |
| 8 | Prepare five-minute demonstration | **Not started** | Depends on working integrated app + slides |

---

## Milestones

### Milestone 1: Initialization

**Goal:** clean, modular, independently runnable foundation with documented
contract and no fabricated results.

#### Repository setup (Shared)

- [x] Inspect existing repository and preserve existing work (repository had no
      commits or project files, only an `origin` remote)
- [x] Create monorepo structure with `backend/`, `frontend/`, and `docs/`
- [x] Add root `.gitignore` (Python, Node, env files, build artifacts, logs)
- [x] Add root `README.md` (overview, stack, setup, run, testing, API summary)
- [x] Add `PROGRESS.md` as single source of truth
- [x] Create Git branches `develop`, `feature/backend`, `feature/frontend`
      (all start from the foundation commit; working branch left on `develop`)

#### Backend foundation (Mahi)

- [x] FastAPI app factory with title, version, OpenAPI, Swagger UI, ReDoc
- [x] API v1 router aggregation (`app/api/routes/__init__.py`)
- [x] CORS middleware driven by `CORS_ORIGINS` setting
- [x] Environment-driven configuration (`app/core/config.py`,
      `.env.example`, defaults work without `.env`)
- [x] Consistent JSON error envelope (`app/core/errors.py`) for 404, 405, 422,
      500, 501
- [x] Pydantic models for health/errors, maze, and algorithm contracts
- [x] Route modules: `health.py`, `maze.py`, `algorithms.py`, `performance.py`
- [x] `POST /api/v1/maze/generate` implemented (randomized DFS carving,
      odd dimensions 5..101, optional seed) and tested
- [x] `POST /api/v1/maze/validate` implemented and tested
- [x] `GET /api/v1/algorithms` implemented with theoretical metadata only
- [x] Algorithm module structure and function signatures (`base.py`, `bfs.py`,
      `dfs.py`, `dijkstra.py`, `astar.py`) *(Milestone 1 snapshot: all four
      raised `NotImplementedError`; implemented in Milestone 2)*
- [x] `POST /api/v1/algorithms/solve` accepts requests and returns `501
      not_implemented` via stubs; timing wrapper already in place (excludes
      parsing/validation/serialization) *(Milestone 1 snapshot; returns real
      results since Milestone 2)*
- [x] `POST /api/v1/performance/compare` accepts requests and returns `501
      not_implemented` via service stub *(Milestone 1 snapshot; returns real
      measurements since Milestone 2)*
- [x] Pytest infrastructure (`pytest.ini`, `tests/conftest.py`, fixtures)
- [x] Backend README

#### Frontend foundation (Meaza)

- [x] React + Vite + TypeScript project configuration with strict typecheck
- [x] Tailwind CSS 4 configured via `@tailwindcss/vite`; production CSS
      utilities verified in build output
- [x] React Router configured with shared `AppLayout` (header, nav, footer,
      API status badge)
- [x] Home page (`HomePage.tsx`)
- [x] Solver page (`SolverPage.tsx`) with grid, algorithm selector, generate /
      solve / reset controls, indicators, legend, status and performance panel
- [x] Comparison page (`ComparisonPage.tsx`) with empty state, table, and
      execution-time / visited / path-length charts
- [x] Mock API adapter (`services/mockApi.ts` + `mockData.ts`) with clearly
      labelled static fixtures and no pathfinding code
- [x] Centralized API service (`services/api.ts`) with Axios, configurable base
      URL (`VITE_API_BASE_URL`), mock switch (`VITE_USE_MOCK_API`), typed
      `ApiError` mapping
- [x] TypeScript API types mirroring `docs/api-contract.md`
- [x] Hooks: `useMazeSolver`, `useComparison`, `useBackendHealth`
- [x] Vitest + Testing Library + jsdom infrastructure (`test/setup.ts`,
      `vite.config.ts`)
- [x] Frontend README

#### API contract and documentation (Shared, drafted in initialization)

- [x] `docs/api-contract.md`: all six endpoints, request/response schemas,
      metric definitions, error envelope and codes, current implementation
      status, mock disclosure, contract change checklist
- [x] Backend models/routes/tests and frontend `types/api.ts` match the
      documented contract
- [x] `docs/architecture.md`: system diagram, layers, ownership, loose-coupling
      guarantees, configuration, testing strategy, Git workflow
- [x] `docs/algorithm-design.md`: interfaces, data structures, planned
      procedures, complexity expectations, fairness, test and measurement plans
- [ ] Both developers have reviewed and accepted the architecture and API
      contract (`Shared`; human review pending — see **B3**)

#### Initialization verification (Shared, verified during initialization)

- [x] Backend starts with Uvicorn; `GET /api/v1/health` returns 200
- [x] Swagger UI `/docs` and OpenAPI `/openapi.json` return 200; all six routes
      registered
- [x] Backend test suite: **61 passed** at initialization (`pytest`; now 108)
- [x] Frontend dev server starts with Vite and serves the app (`npm run dev`)
- [x] Frontend test suite: **26 passed** (`npm test`)
- [x] TypeScript checks pass (`npm run typecheck`)
- [x] Production build succeeds with compiled Tailwind CSS (`npm run build`)
- [x] CORS preflight from `http://localhost:5173` returns 200 with
      `access-control-allow-origin`; unknown origin not allowed (backend test)
- [x] Frontend API client in live mode (`VITE_USE_MOCK_API=false`) successfully
      called a running backend for health, algorithm catalog, maze generate,
      maze validate, and correctly mapped `501` and `422` error envelopes
      *(initialization; later re-verified for all six endpoints including real
      solve/compare)*
- [x] Mock API mode works without any backend running
- [x] Independent startup of both applications confirmed

---

### Milestone 2: Independent Development

#### Mahi — backend & algorithms

- [x] Maze representation and validation implemented + tested *(completed
      during initialization so `/maze/validate` is usable)*
- [x] Random maze generation implemented + tested *(completed during
      initialization; not a pathfinding algorithm)*
- [x] BFS implemented from scratch in `app/algorithms/bfs.py` using queue,
      visited set, parent pointers; returns `AlgorithmResult`
- [x] DFS implemented from scratch in `app/algorithms/dfs.py` using stack,
      visited set, parent pointers; returns `AlgorithmResult`
- [x] Dijkstra implemented from scratch in `app/algorithms/dijkstra.py` using
      `heapq`, distance map, parent pointers; returns `AlgorithmResult`
- [x] A\* implemented from scratch in `app/algorithms/astar.py` using `heapq`
      + Manhattan heuristic, g-scores, parent pointers; returns `AlgorithmResult`
- [x] `POST /api/v1/algorithms/solve` returns real results instead of `501`
      for all four algorithms *(live-verified with `curl` and the frontend API
      client)*
- [x] `performance_service.compare_algorithms` implemented with real timing
      (mean over `runs`, request-order tie-break, fresh grid copy per run)
      *(live-verified)*
- [x] Backend algorithm unit tests added (`tests/test_pathfinding.py`: path
      validity, optimality, DFS suboptimality, no-path, adjacent, start==end,
      determinism, no grid mutation, canonical order, generated mazes)
- [x] Backend performance/comparison tests added (`tests/test_performance.py`:
      default/requested order, runs semantics, mean timing, tie-break, fresh
      grid copies, real output shape, validation errors)
- [x] All backend tests pass after implementation (**108 passed**, 1 warning)
- [ ] Notify Meaza when live solve/compare endpoints are available *(endpoints
      are live, tested, and handoff is recorded in docs; direct person-to-person
      notification still to be sent by Mahi — no messaging channel used here)*

#### Meaza — frontend & visualization

- [x] Home page with project description, team, navigation, start button
- [x] Solver page with grid, algorithm selector, generate/solve/reset controls,
      status panel, stats
- [x] Maze grid visualization: walls, start, destination, visited cells, final
      path, legend, responsive layout
- [x] Interactive wall toggling wired through `MazeGrid`/`useMazeSolver`
      (enabled only in live API mode; mock mode keeps the fixed fixture)
- [x] Comparison page with empty state, comparison table, execution-time chart,
      visited-nodes comparison, path-length comparison
- [x] Mock API integration and clear mock-data labelling throughout UI
- [x] Frontend tests (26 passing on Node 26.14.0 baseline), TypeScript typecheck, production build
- [ ] Add frontend tests for live-mode error states and wall editing
      *(written: `api.live.test.ts` [8/8 passing in Node env], `SolverPage.live.test.tsx`, `ComparisonPage.live.test.tsx`; typecheck/build pass; jsdom execution pending Node `>=22.22.2` / `24.15+` / `26.x` — see **B6**)*
- [ ] Review UI polish/accessibility after first joint review *(added `useComparison` stale-response guard + live-only `Fastest` badge in `ComparisonTable`; full review still pending)*

#### Milestone 2 shared review

- [ ] Review backend pull request from `feature/backend` into `develop`
- [ ] Review frontend pull request from `feature/frontend` into `develop`
- [ ] Confirm no contract drift after implementation *(type/model check passed: `frontend/src/types/api.ts` matches `backend/app/models/algorithm.py`; joint sign-off pending)*

> **Backend status:** BFS, DFS, Dijkstra, A\*, real solve/compare results, and
> backend tests are implemented and verified. Frontend live-mode UI/browser
> integration, shared contract review, and Milestone 4 experimental results
> remain open. Do not mark those tasks complete until verified.

---

### Milestone 3: Integration

- [x] Backend CORS configured and verified (tests + live preflight)
- [x] Frontend API base URL configurable via `VITE_API_BASE_URL`
- [x] Frontend can call backend health endpoint through `services/api.ts`
      (verified live against Uvicorn; layout badge shows API connected/offline)
- [x] Centralized API communication in `frontend/src/services/api.ts`
- [x] Mock API available for independent frontend development
- [x] Live-mode API error mapping verified (`501 not_implemented`, `422
      validation_error`, network failure handling in service)
- [ ] Connect solver page to real `POST /algorithms/solve` results
      *(backend endpoint implemented and verified; frontend live-mode UI
      verification pending)*
- [ ] Connect comparison page to real `POST /performance/compare` results
      *(backend endpoint implemented and verified; frontend live-mode UI
      verification pending)*
- [ ] Verify visited/path visualization against real backend results
      *(backend ready; browser verification pending)*
- [ ] Verify wall editing end-to-end in live mode with real solve
      *(backend ready; see **B5**)*
- [ ] Test API communication in a real browser session (beyond service-level
      live verification) *(backend ready; see **B4**)*
- [ ] Fix integration problems found
- [ ] Both developers review integration pull requests into `develop`

---

### Milestone 4: Evaluation

- [x] Define benchmark maze suite: reproducible generated sizes/seeds plus
      loopy/open and unsolvable grids *(implemented in `results/run_benchmarks.py`:
      perfect 11/21/31/51 with `seed=42`, loopy 21×21, open 21×21 with barriers,
      narrow 15×15 corridor, unsolvable 11×11)*
- [x] Record environment details (device/CPU, OS, Python version, commit)
      *(saved in `results/benchmark_results.json` and `results/evaluation_summary.md`)*
- [x] Run all four algorithms on every benchmark configuration via real
      endpoints / controlled script *(executed through `performance_service.compare_algorithms`, `runs=10`)*
- [x] Collect actual performance results: execution time, explored nodes,
      visited nodes, path length, found status
- [x] Store raw results in a reproducible file *(saved in `results/benchmark_results.json` and `results/benchmark_results.csv`)*
- [x] Compare algorithms and identify trends (e.g., A\* vs Dijkstra expansions)
      *(A\* cut expansions by 55.7% on loopy 21×21; DFS returned 64 vs optimal 40)*
- [x] Analyze observed behaviour against theoretical time/space complexity
      *(documented in `results/evaluation_summary.md`)*
- [x] Update docs/report with measured results only; clearly separate
      theoretical complexity, measured data, and mock fixtures
      *(`results/evaluation_summary.md` written with measured values only; academic
      report paste-in remains in Milestone 5)*

> Mock fixture values in `frontend/src/services/mockData.ts` are illustrative
> and must never be used as experimental results.

---

### Milestone 5: Final Submission

- [ ] Complete academic report
- [ ] Final testing of the complete application (backend, frontend, live
      integration, key flows)
- [ ] Capture screenshots of Home, Solver, and Comparison pages (with real
      results)
- [ ] Prepare presentation slides
- [ ] Prepare and rehearse the five-minute demonstration
- [ ] Final code cleanup, documentation check, and contract consistency check
- [ ] Merge final work into `develop` (and tag/release as agreed)
- [ ] Submit source code and required deliverables

---

## Task Dependencies and Critical Path

```text
Mahi: BFS/DFS/Dijkstra/A* + tests + real solve/compare   [DONE on feature/backend]
        │
        ├──► solve endpoint returns real results
        │        ├──► Meaza: live solver verification + wall editing + browser test [PENDING]
        │        └──► real algorithm outputs for evaluation
        │
        └──► performance_service.compare_algorithms (mean over runs)
                 ├──► compare endpoint returns real results
                 ├──► Meaza: live comparison page verification [PENDING]
                 └──► Milestone 4 actual results
                          └──► comparison analysis / report / slides / demo (Milestones 4–5)

Shared: review architecture + API contract [B3] ──► changes (if any) coordinated per contract checklist
Meaza: UI + mock mode work is independent; live-mode UI/browser verification now unblocked
```

| Dependency | Blocks | Owner |
| --- | --- | --- |
| Four algorithm implementations + tests *(done)* | Real solve results; real compare service; live solver visualization; live comparison page; all experimental results | Mahi |
| Real solve endpoint *(done, verified)* | Live-mode solver verification and wall-edit end-to-end test | Meaza (verify) |
| Real compare service *(done, verified)* | Live comparison page; actual performance evaluation | Meaza (verify) → Shared |
| Joint review of contract/architecture | Any contract changes; avoid rework in integration | Shared |
| Actual results + complete integration | Report, slides, screenshots, demo | Shared |
| Final integration testing | Source submission | Shared |

---

## Blockers and Outstanding Issues

| ID | Blocker / issue | Owner | Impact | Next step |
| --- | --- | --- | --- | --- |
| **B1** | **Resolved (2026-12-31):** BFS, DFS, Dijkstra, A\* and `POST /algorithms/solve` implemented and verified by Mahi | Mahi | No longer blocks; live solver page can show real results | None — kept for history; Meaza still needs live-mode UI/browser verification |
| **B2** | **Resolved (2026-12-31):** `POST /performance/compare` and `performance_service.compare_algorithms` implemented with real timing and verified by Mahi | Mahi | No longer blocks; comparison page and evaluation can use real measurements | None — kept for history; Meaza still needs live-mode UI/browser verification |
| **B3** | Architecture and API contract have not yet been formally reviewed/accepted by both developers | Shared | Potential contract rework if either developer disagrees; keep changes documented | Schedule a short joint review; record any agreed changes in `docs/api-contract.md` and notify |
| **B4** | Browser-level integration test not yet performed (service-level live calls to all six endpoints + backend/Vite startup checks verified; browser UI pending) | Shared | Live UI behaviours (badge, error display, wall editing) not yet observed in a real browser | Run both servers with `VITE_USE_MOCK_API=false`, exercise Solver/Comparison pages in browser |
| **B5** | Wall editing is intentionally disabled in mock mode and not yet verified against a live solve endpoint | Meaza / Mahi | Click-to-toggle UX unproven end to end | Verify cell toggling + solve + reset in live mode; adjust tests |
| **B6** | Environment baseline is Python 3.14.4 / Node 26.14.0; this machine has Python 3.12.5 and Node `v22.12.0` | Shared | Backend `pytest` passes (108 passed), `npm run typecheck` and `npm run build` pass, and API tests pass in `--environment node`, **but** Vitest `jsdom@31.3.0` fails to boot on Node `v22.12.0` (`undici@8.14.1` requires `>=22.19.0`, `zlib.createZstdDecompress` is `undefined`) | Upgrade Node on this machine to `22.22.2+`, `24.15+`, or `26.x`, then re-run `npm test` to verify all jsdom test files (including `SolverPage.live.test.tsx` and `ComparisonPage.live.test.tsx`) |

**Known environment failure on this machine (B6):** Vitest `jsdom` pool cannot start under Node `v22.12.0` (upgrade Node to run the full 8-file suite). Backend: 108 passed (1 deprecation warning). Frontend: `typecheck` and `build` pass; `api.test.ts` + `api.live.test.ts` pass in `--environment node` (21/21).

### Environment & tooling notes (non-blocking)

- Backend installs and tests also emit one Starlette deprecation warning about
  using `httpx` with `Starlette TestClient` (suggests `httpx2`). It does not
  affect test results; revisit if the dependency changes.
- `npm install` and `pip install` were slow on the initialization network;
  dependencies are pinned in `requirements.txt` and `package-lock.json` to
  keep installs reproducible.
- The backend's generated mazes are perfect mazes (unique simple path), so
  path-length differences for DFS require loopy/open benchmark grids; see
  `docs/algorithm-design.md` §7.

---

## Verified Baseline (2026-12-31, backend Milestone 2)

| Check | Command / method | Result |
| --- | --- | --- |
| Backend tests | `cd backend && .venv/bin/python -m pytest` | **108 passed**, 1 deprecation warning |
| Backend syntax/compile | `.venv/bin/python -m compileall -q app tests` | Passed |
| Backend startup | `.venv/bin/python -m uvicorn app.main:app --port 8000` | Started; `GET /api/v1/health` → `{"status":"ok","service":"Maze Solver API","version":"0.1.0"}` |
| Swagger / OpenAPI | `curl /docs`, `/openapi.json` | HTTP 200; six contract routes registered |
| Live maze generate/validate | `curl POST /api/v1/maze/generate` + `/validate` | Working (perfect maze stats valid) |
| Solve / compare live | `curl POST .../solve`, `.../compare` | HTTP `200` with real paths/stats for all four algorithms, real mean times over `runs`, request-order results and fastest choice; `422` on invalid input |
| CORS preflight | `curl -X OPTIONS` with `Origin: http://localhost:5173` | HTTP 200; `access-control-allow-origin` returned *(initialization)* |
| Frontend typecheck | `cd frontend && npm run typecheck` | Passed *(initialization; frontend unchanged by backend work)* |
| Frontend tests | `cd frontend && npm test` | **26 passed** in 5 files *(initialization; frontend unchanged)* |
| Frontend build | `cd frontend && npm run build` | Passed; Tailwind utilities present in built CSS *(initialization; frontend unchanged)* |
| Frontend dev server | `npm run dev` + `curl /` | HTTP 200; app HTML served *(initialization)* |
| Live API client | Temporary Vitest live test (deleted after run) with `VITE_USE_MOCK_API=false` against Uvicorn | All six endpoints succeeded through the frontend client, including real solve for all four algorithms and real compare with subset/order/runs; invalid input mapped to `ApiError` |
| Mock mode | Frontend tests + service tests | Works without backend (still frontend default) |

---

## Change Log

> Add newest entries at the top. Keep entries short, factual, and owned.

### 2026-12-31 — Milestone 4: Reproducible benchmark suite & real evaluation results

- **[Shared / Evaluation]** Created `results/run_benchmarks.py` calling `performance_service.compare_algorithms` (`runs=10`, fresh grid copy per run, zero edits to backend code) across 8 deterministic cases (perfect 11×11, 21×21, 31×31, 51×51; loopy 21×21; open 21×21; narrow 15×15; unsolvable 11×11).
- **[Shared / Results]** Collected real measurements into `results/benchmark_results.json` and `results/benchmark_results.csv`, and wrote empirical vs. theoretical analysis in `results/evaluation_summary.md`. Key findings: DFS produced suboptimal paths on loopy (`64` vs optimal `40`) and open (`76` vs `72`) grids; A\* reduced expansions by **55.7%** on loopy 21×21 (`135` vs `305`); Dijkstra matched BFS node counts while running ~1.3–1.5× slower due to `heapq` overhead; BFS scaled linearly from `0.0774 ms` (`11×11`, 29 explored) to `1.2400 ms` (`51×51`, 479 explored).
- **Still open (human/external steps only):** Node upgrade to run `jsdom` suite (**B6**), manual browser check / Chrome remote debugging (**B4**, **B5**), joint doc/contract sign-off (**B3**) and PR merge, academic report paste-in + screenshots + slides + 5-min demo rehearsal (Milestone 5).

### 2026-12-31 — Milestone 2/3 prep: Frontend live-mode tests, polish & backend verification (`feature/frontend`)

- **[Meaza / Frontend]** Switched to `feature/frontend` (containing merged PR #1 `8085df1`), verified zero schema drift between `frontend/src/types/api.ts` and `backend/app/models/algorithm.py`.
- **[Meaza / Frontend]** Added stale-response `operationId` guard to `frontend/src/hooks/useComparison.ts` and surfaced `fastest_algorithm` with a live-only `Fastest` badge in `ComparisonTable.tsx` / `ComparisonPage.tsx` (hidden in mock mode).
- **[Meaza / Tests]** Added live-mode test suites: `services/api.live.test.ts` (8 tests — contract calls and `422`/`501`/`500`/timeout/network/generic error mapping), `pages/SolverPage.live.test.tsx` (4 tests — wall editing, start/end protection, unsolvable `found: false`, API errors + reset, init failure), and `pages/ComparisonPage.live.test.tsx` (3 tests — live metrics + `Fastest` badge, no-path formatting, compare/generate errors).
- **[Verification]** Backend `pytest`: **108 passed** (1 warning) on Python 3.12.5; live Uvicorn probe passed for all 6 endpoints (including blocked/unsolvable solve, `runs: 3` compare, CORS preflight, and `422`). Frontend `npm run typecheck` and `npm run build` passed; `api.test.ts` + `api.live.test.ts` passed **21/21** in `--environment node`.
- **[Open blockers]** Full `npm test` (jsdom) blocked on this machine by Node `v22.12.0` vs `undici@8.14.1`/`jsdom@31.3.0` (**B6**). Live browser check (**B4**, **B5**) could not run automatically because Chrome remote debugging (`DevToolsActivePort`) was unavailable; both dev servers stopped cleanly after attempt.

### 2026-12-31 — Milestone 2: Backend algorithms and real comparison

- **[Mahi / Backend]** Implemented BFS, DFS, Dijkstra, and A* from scratch in
  `backend/app/algorithms/` with standard library only, canonical neighbour
  order, parent-pointer path reconstruction, shared `AlgorithmResult`, and no
  input-grid mutation.
- **[Mahi / Backend]** Implemented `performance_service.compare_algorithms`:
  fresh grid copy per run before timing, mean wall-clock time over `runs`,
  request-order results, fastest by lowest mean with request-order tie-break.
- **[Mahi / Backend]** Reworked/added tests: `tests/test_pathfinding.py`,
  updated `tests/test_algorithms.py`, new `tests/test_performance.py`; backend
  suite now **108 passed** (1 Starlette deprecation warning). Removed obsolete
  route OpenAPI `501` response metadata; global `501` handler remains reserved.
- **[Mahi / Docs]** Updated `docs/algorithm-design.md`, `docs/api-contract.md`,
  `docs/architecture.md`, `backend/README.md`, root `README.md`, and
  `PROGRESS.md` to reflect implemented behavior and verified baseline. No
  schema/frontend contract changes; frontend still defaults to mock mode.
- **[Mahi / Verification]** Live Uvicorn `curl` checks passed for health,
  generate, solve (all four algorithms), compare (default/subset/runs), and
  validation `422`; temporary frontend API-client live test against Uvicorn
  passed all six endpoints and was deleted after verification.
- **Not done (honestly recorded):** Meaza's live-mode UI/browser integration
  and wall-edit verification, shared contract/PR review, Milestone 4
  experimental results, report, slides, demo.

### 2026-12-31 — Milestone 1: Initialization (Shared foundation)

- **[Shared]** Inspected empty repository (no commits, only `origin` remote);
  created monorepo structure, root `.gitignore`, `README.md`, `PROGRESS.md`,
  and Git branches `develop`, `feature/backend`, `feature/frontend`.
- **[Mahi / Backend foundation]** Created FastAPI app, config, error envelope,
  CORS, versioned router; Pydantic models for common/maze/algorithm; route
  modules for health, maze, algorithms, performance; maze generation and
  validation services; algorithm module stubs with interfaces/docstrings/
  complexity notes; 61 passing tests; backend README and `.env.example`.
- **[Meaza / Frontend foundation]** Created React + Vite + TypeScript app with
  Tailwind CSS 4 (`@tailwindcss/vite`), React Router layout, Home/Solver/
  Comparison pages, MazeGrid + legend, AlgorithmSelector, ComparisonTable,
  PerformanceChart, mock adapter + static labelled fixtures, centralized
  Axios API service with typed errors, hooks, 26 passing tests, frontend README
  and `.env.example`.
- **[Shared / Contract & docs]** Wrote `docs/api-contract.md` (six endpoints,
  schemas, error envelope, metric definitions, current status), 
  `docs/architecture.md`, and `docs/algorithm-design.md`; verified independent
  startup, health endpoint, Swagger UI, Tailwind build, CORS preflight, mock
  mode, and live API client error mapping.
- **Not done (honestly recorded):** pathfinding algorithms, solve/compare
  real results, joint contract review, browser-level integration, actual
  experimental results, report, slides, demo.

---

## Working Rules (keep this file trustworthy)

1. Mark a task `[x]` only when it is implemented **and verified**. If it is
   partially done, keep `[ ]` and explain the status in the note.
2. Update this file after meaningful changes; keep it the single source of
   truth rather than duplicating status in chat or other docs.
3. Do not overwrite or revert the other developer's progress. Add notes under
   your own ownership or in the shared section.
4. If you hit a blocker, add or update an entry in **Blockers and Outstanding
   Issues** with owner, impact, and next step; reflect dependent tasks in
   **Task Dependencies**.
5. Contract changes require updating `docs/api-contract.md` first, then
   notifying the other developer before dependent code changes.
6. Never record mock fixture values or invented numbers as experimental
   results. Measured results are collected only in Milestone 4 from real runs.
7. Link notable verification commands/results in the **Verified Baseline**
   section when they change (update date and counts).
