# Maze Solver — Backend

FastAPI backend for the AASTU SWENG5012 **Maze Solver** project. Owned by **Mahi**.

The backend validates and generates mazes, implements four pathfinding
algorithms from scratch (BFS, DFS, Dijkstra, A*), solves mazes, and measures
real algorithm performance across repeated runs. All six API endpoints are
implemented and tested.

## Stack

| Package | Version |
| --- | --- |
| Python | 3.11+ (verified with 3.14.4) |
| FastAPI | 0.170.9 |
| Uvicorn | 0.58.0 |
| Pydantic | 2.14.4 |
| pydantic-settings | 2.16.4 |
| pytest | 9.2.0 |
| httpx | 0.29.0 (test client transport) |

No pathfinding library is used. Standard-library data structures only.

## Setup

Run from the `backend/` directory:

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # optional; sensible defaults exist
```

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

- Swagger UI: <http://localhost:8000/docs>
- ReDoc: <http://localhost:8000/redoc>
- OpenAPI JSON: <http://localhost:8000/openapi.json>
- Health check: <http://localhost:8000/api/v1/health>

## Test

```bash
pytest
```

Verified baseline: **108 passed**, 1 Starlette `httpx` deprecation warning.
The suite covers health/OpenAPI/CORS/error envelopes, maze validation,
deterministic maze generation + connectivity, the algorithm catalog, pure
algorithm tests (validity, shortest paths, DFS suboptimality, no-path,
determinism, no grid mutation, start == end, generated mazes), real solve
responses, comparison endpoint contracts and validation errors, and
performance-service semantics (mean over runs, request-order tie-break, fresh
grid copy per run).

## Layout

```text
backend/
├── app/
│   ├── main.py                  # create_app(), CORS, router mounting
│   ├── api/routes/
│   │   ├── __init__.py          # api_router aggregation
│   │   ├── health.py            # GET  /api/v1/health
│   │   ├── maze.py              # POST /api/v1/maze/generate, /validate
│   │   ├── algorithms.py        # GET  /api/v1/algorithms, POST /algorithms/solve
│   │   └── performance.py       # POST /api/v1/performance/compare
│   ├── core/
│   │   ├── config.py            # pydantic-settings Settings + get_settings()
│   │   └── errors.py            # consistent {"error": {...}} envelope
│   ├── models/
│   │   ├── common.py            # ErrorResponse, HealthResponse
│   │   ├── maze.py              # MazeSpec, generation/validation models
│   │   └── algorithm.py         # algorithm enum, solve/compare models, catalog
│   ├── algorithms/              # pure Python, no FastAPI/Pydantic imports
│   │   ├── base.py              # AlgorithmResult, Coordinate, DIRECTIONS
│   │   ├── bfs.py               # BFS: deque frontier, optimal on unweighted grid
│   │   ├── dfs.py               # DFS: explicit stack, not optimal
│   │   ├── dijkstra.py          # Dijkstra: heapq, distances + closed set
│   │   └── astar.py             # A*: heapq + Manhattan heuristic
│   ├── services/
│   │   ├── maze_service.py      # maze generation + validation statistics
│   │   └── performance_service.py  # comparison: mean timed runs, tie-break
│   └── utils/                   # reserved for small shared helpers
├── tests/                       # pathfinding, algorithms API, performance, maze, health
├── requirements.txt
├── pytest.ini
├── .env.example
└── README.md
```

## Endpoint status

| Method | Path | Status |
| --- | --- | --- |
| GET | `/api/v1/health` | Implemented |
| GET | `/api/v1/algorithms` | Implemented (static theoretical metadata) |
| POST | `/api/v1/maze/generate` | Implemented (randomized DFS carving) |
| POST | `/api/v1/maze/validate` | Implemented |
| POST | `/api/v1/algorithms/solve` | Implemented (all four algorithms; measured `execution_time_ms`) |
| POST | `/api/v1/performance/compare` | Implemented (fresh grid copy per run; mean measured time over `runs`) |

The full request/response contract lives in
[`../docs/api-contract.md`](../docs/api-contract.md).

## Configuration

Environment variables (or `backend/.env`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_NAME` | `Maze Solver API` | Service name in health response / OpenAPI |
| `APP_VERSION` | `0.1.0` | API version |
| `DEBUG` | `false` | Debug flag |
| `API_V1_PREFIX` | `/api/v1` | Version prefix for all routes |
| `CORS_ORIGINS` | `["http://localhost:5173","http://127.0.0.1:5173"]` | JSON list of allowed frontend origins |

## Error envelope

All non-2xx responses use the same shape:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "details": [
      { "field": "maze", "message": "Value error, end coordinate [3, 1] must be on a walkable cell (0)", "type": "value_error" }
    ]
  }
}
```

- `422` validation failures include `details` with `{field, message, type}`.
- The `501 not_implemented` handler is reserved for future unimplemented
  features; no current endpoint raises it.

## Algorithm and timing notes

- All four algorithms are pure functions `(grid, start, end) -> AlgorithmResult`
  in `app/algorithms/*.py`, using only the standard library. They do not import
  FastAPI/Pydantic, do not mutate the input grid, and expand neighbours in the
  canonical order up, right, down, left.
- The solve route times only the algorithm call with `time.perf_counter()` and
  returns the shared `SolveResponse` contract.
- The comparison service copies the grid before timing each run, runs each
  selected algorithm `runs` times, reports the mean in `execution_time_ms`, and
  chooses `fastest_algorithm` by lowest mean time with ties going to request
  order. No timing value is cached or hard-coded.
- For experimental measurements, see `docs/algorithm-design.md` section 7. Note
  that generated perfect mazes have a unique simple path, so path-length
  differences for DFS require loopy/open benchmark grids.

## Status and handoff

Backend Milestone 2 work is complete: algorithms, real solve/compare results,
tests, and docs are updated on `feature/backend`. Next steps belong to Meaza
and shared integration: switch the frontend to live mode, verify overlays and
wall editing against real results in a browser, and update frontend tests/docs
(including the stale `501` note in `frontend/README.md`).
