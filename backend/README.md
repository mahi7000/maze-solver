# Maze Solver — Backend

FastAPI backend for the AASTU SWENG5012 **Maze Solver** project. Owned by **Mahi**.

The backend validates and generates mazes, exposes metadata for four pathfinding
algorithms, and defines the shared solve/performance contract. The four
pathfinding algorithms are **not implemented yet** (Milestone 2); their modules
contain the interface, docstrings, and complexity notes only.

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

The suite covers health/OpenAPI/CORS/error envelopes, maze validation,
deterministic maze generation + connectivity, the algorithm catalog, endpoint
contracts, and that algorithm stubs return `501 not_implemented`.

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
│   │   ├── bfs.py               # stub
│   │   ├── dfs.py               # stub
│   │   ├── dijkstra.py          # stub
│   │   └── astar.py             # stub + manhattan_distance()
│   ├── services/
│   │   ├── maze_service.py      # maze generation + validation statistics
│   │   └── performance_service.py  # comparison stub (raises 501)
│   └── utils/                   # reserved for small shared helpers
├── tests/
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
| POST | `/api/v1/algorithms/solve` | Route + contract ready; returns `501` until algorithms exist |
| POST | `/api/v1/performance/compare` | Route + contract ready; returns `501` until algorithms/perf service exist |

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
- Calling an algorithm stub raises `NotImplementedError`, which the app
  converts to `501 {"error": {"code": "not_implemented", ...}}`.

## Notes for Milestone 2 (Mahi)

1. Implement `bfs`, `dfs`, `dijkstra`, `astar` in `app/algorithms/*.py` using
   only the standard library. They must return `AlgorithmResult` and must not
   import FastAPI/Pydantic or mutate the input grid.
2. The `POST /algorithms/solve` route already wraps the algorithm call with
   `time.perf_counter()` and builds `SolveResponse`; it will start returning
   results as soon as the functions stop raising `NotImplementedError`.
3. Implement `performance_service.compare_algorithms` using the documented
   semantics (mean over `runs`, ties by request order) and actual timing only.
4. Add algorithm unit tests and real live comparison tests; do not hard-code
   performance values anywhere in the backend.
5. Update `docs/algorithm-design.md` and `docs/api-contract.md` if any interface
   changes, then notify Meaza before dependent frontend changes.
