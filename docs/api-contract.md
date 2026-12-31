# Maze Solver — API Contract

**Status:** implemented contract — all six endpoints are live and tested on the
backend (algorithms and performance comparison implemented 2026-12-31).
**Last updated:** 2026-12-31
**Base URL (local):** `http://localhost:8000/api/v1`
**Content type:** `application/json` for every request body and response body.

This document is the single source of truth for communication between the
frontend (`frontend/`, Meaza) and backend (`backend/`, Mahi). The frontend
mirrors these schemas in `frontend/src/types/api.ts`; the backend implements
them in `backend/app/models/`.

> **Change rule:** if a schema, endpoint, field name, or semantic definition
> changes, update this document first, update `frontend/src/types/api.ts` and
> the backend models/tests together, and notify the other developer before
> changing dependent code. Do not silently drift from this contract.

---

## 1. Conventions

- **Coordinates** are `[row, column]`, zero-based, with row `0` at the top and
  column `0` at the left. Maximum row = `rows - 1`, maximum column = `cols - 1`.
- **Maze grid** is rectangular: every row has the same length. Cell values are
  JSON integers:
  - `0` = walkable
  - `1` = wall
- Grid cells, coordinates, and other integer fields are validated as strict
  JSON integers (no quoted strings, booleans, or decimals).
- **Movement** is four-directional only (up, right, down, left). Diagonal moves
  are not allowed. All walks cost `1` (unweighted grid).
- **Endpoints** start and end on walkable cells and must be different cells.
- **Base path:** every endpoint is prefixed with `/api/v1`. Swagger UI is at
  `GET /docs`, ReDoc at `GET /redoc`, OpenAPI JSON at `GET /openapi.json`
  (outside the versioned prefix, provided by FastAPI).
- **CORS:** allowed origins come from the backend `CORS_ORIGINS` setting
  (default `http://localhost:5173` and `http://127.0.0.1:5173`). Errors,
  including preflight failures, still come from the backend middleware as
  described in section 3.

---

## 2. Endpoint summary

| Method | Path | Purpose | Current status |
| --- | --- | --- | --- |
| `GET` | `/health` | Service health check | **Implemented** |
| `GET` | `/algorithms` | List supported algorithms + theoretical metadata | **Implemented** |
| `POST` | `/maze/generate` | Generate a random perfect maze | **Implemented** |
| `POST` | `/maze/validate` | Validate a maze payload and return cell statistics | **Implemented** |
| `POST` | `/algorithms/solve` | Solve a maze with one algorithm | **Implemented** |
| `POST` | `/performance/compare` | Run several algorithms on one maze and compare | **Implemented** |

All six endpoints are live on the backend. The frontend still defaults to mock
mode until Meaza completes live-mode integration and verification; mock
fixtures remain clearly labelled as illustrative and are not backend results.

---

## 3. Error contract

Every non-2xx response has this envelope:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "maze",
        "message": "Value error, end coordinate [3, 1] must be on a walkable cell (0)",
        "type": "value_error"
      }
    ]
  }
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `error.code` | string | Stable machine-readable code (see table below). |
| `error.message` | string | Human-readable summary, safe to show in the UI. |
| `error.details` | array, optional | Present for validation errors. Each item has `field` (dot path into the request body), `message`, and `type`. |

### Error codes and statuses

| HTTP status | `error.code` | When |
| --- | --- | --- |
| `404` | `not_found` | Unknown route |
| `405` | `method_not_allowed` | Route exists but HTTP method is wrong |
| `422` | `validation_error` | Request body fails Pydantic/schema validation; `details` lists issues |
| `500` | `internal_error` | Unexpected server error (details are logged, not leaked) |
| `501` | `not_implemented` | Reserved: maps any future `NotImplementedError` to this code; no current endpoint returns it |

### Validation `field` paths

`field` is a dot path into the request body:

- Cell shape issues point to the exact cell, e.g. `grid.2.1`.
- Missing/typed fields point to the field, e.g. `grid`, `algorithm`, `runs`.
- Model-level cross-field checks (for example "start must be walkable" or
  "rows and cols must be odd") are reported at the model: `body` for top-level
  `MazeSpec`/`MazeGenerateRequest` bodies, or `maze` when the maze is nested
  inside a solve/compare request.

Example `422` for an invalid solve request:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "maze",
        "message": "Value error, end coordinate [3, 1] must be on a walkable cell (0)",
        "type": "value_error"
      }
    ]
  }
}
```

All six implemented endpoints return either a documented `200` response or a
validation/HTTP error with this envelope; none currently return `501`.

---

## 4. Shared schemas

### 4.1 `Coordinate`

A two-element JSON array of strict integers: `[row, column]`.

### 4.2 `MazeSpec`

The maze payload used by `/maze/validate`, `/algorithms/solve`, and
`/performance/compare`.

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

| Field | Type | Constraints |
| --- | --- | --- |
| `grid` | `integer[][]` | At least one row; rows non-empty and equal length; every cell is exactly `0` or `1` |
| `start` | `Coordinate` | Inside the grid; cell must be `0`; must differ from `end` |
| `end` | `Coordinate` | Inside the grid; cell must be `0`; must differ from `start` |

Mazes need not be solvable; `found: false` is a valid solve result.

### 4.3 `AlgorithmName`

One of the exact strings: `"bfs"`, `"dfs"`, `"dijkstra"`, `"astar"`.

### 4.4 Result metric definitions (apply to all four algorithms)

These definitions are fixed so comparisons are fair:

| Field | Definition |
| --- | --- |
| `visited` | Coordinates of nodes discovered (added to the visited set), in discovery order. Includes `start` and, when found, `end`. |
| `explored_nodes` | Count of nodes removed from the frontier and expanded, including the goal when it is expanded. |
| `path` | Ordered cells from `start` to `end`, both inclusive, when found; otherwise `[]`. |
| `path_length` | Number of edges in `path` (`len(path) - 1`) when found; `0` when not found. |
| `execution_time_ms` | Wall-clock milliseconds of the algorithm call only. Excludes parsing, validation, serialization, and mock delays. For `/performance/compare`, the mean over `runs` timed runs. |

`execution_time_ms` is a JSON number (`float`), never a string. No performance
value is returned until it is measured by an actual execution.

---

## 5. Endpoints

### 5.1 `GET /api/v1/health`

Checks that the API is running. **Implemented.**

**Request:** no body or parameters.

**Response `200`:**

```json
{
  "status": "ok",
  "service": "Maze Solver API",
  "version": "0.1.0"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `status` | `"ok"` | Literal |
| `service` | string | From backend `APP_NAME` setting |
| `version` | string | From backend `APP_VERSION` setting |

---

### 5.2 `GET /api/v1/algorithms`

Returns metadata for all four supported algorithms. **Implemented** (static
theoretical metadata; no measured data).

**Request:** no body or parameters.

**Response `200` `AlgorithmsResponse`:**

```json
{
  "algorithms": [
    {
      "id": "bfs",
      "name": "Breadth-First Search",
      "description": "Explores cells in increasing order of edge distance with a FIFO queue. Complete and optimal on unweighted grids.",
      "data_structure": "Queue (collections.deque)",
      "time_complexity": "O(V + E)",
      "space_complexity": "O(V)",
      "guarantees_shortest_path": true
    }
  ]
}
```

The response always contains the four entries in this order:

| `id` | `name` | `data_structure` | `time_complexity` | `space_complexity` | `guarantees_shortest_path` |
| --- | --- | --- | --- | --- | --- |
| `bfs` | Breadth-First Search | Queue (`collections.deque`) | `O(V + E)` | `O(V)` | `true` |
| `dfs` | Depth-First Search | Stack (`list`) | `O(V + E)` | `O(V)` | `false` |
| `dijkstra` | Dijkstra's Algorithm | Min-priority queue (`heapq`) | `O((V + E) log V)` | `O(V)` | `true` |
| `astar` | A* Search | Min-priority queue (`heapq`) + Manhattan heuristic | `O(E log V) worst case` | `O(V)` | `true` |

Complexity strings are theoretical bounds (`V` = grid cells, `E` = adjacency
edges; `E <= 4V` on a four-neighbour grid). Descriptions and full strings are
defined in `backend/app/models/algorithm.py` (`ALGORITHM_CATALOG`).

---

### 5.3 `POST /api/v1/maze/generate`

Generates a random **perfect maze** (connected, acyclic, exactly one simple path
between any two walkable cells). **Implemented.**

**Request `MazeGenerateRequest`:**

```json
{ "rows": 15, "cols": 15, "seed": 42 }
```

| Field | Type | Default | Constraints |
| --- | --- | --- | --- |
| `rows` | integer | `15` | `5 <= rows <= 101`; must be **odd** |
| `cols` | integer | `15` | `5 <= cols <= 101`; must be **odd** |
| `seed` | integer or omitted | none | If present: `0 <= seed <= 4294967295`; controls the random generator |

All fields are optional; `{}` generates the default 15 × 15 maze.

**Response `200` `MazeSpec`:**

```json
{
  "grid": [
    [0, 0, 0, 0, 0],
    [1, 1, 1, 1, 0],
    [0, 0, 0, 1, 0],
    [0, 1, 1, 1, 0],
    [0, 0, 0, 0, 0]
  ],
  "start": [0, 0],
  "end": [4, 4]
}
```

- `start` is always `[0, 0]`; `end` is always `[rows - 1, cols - 1]`.
- Both are walkable (`0`).
- The same `seed` reproduces the same grid; omitting `seed` gives a random maze.
- Construction: randomized depth-first carving over the even-coordinate cell
  lattice; passages form a spanning tree. See `docs/algorithm-design.md`.
- This generator uses no pathfinding algorithm.

**Errors:** `422 validation_error` for even dimensions, out-of-range dimensions
or seed, or wrong types. Example — even dimensions:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "body",
        "message": "Value error, rows and cols must both be odd so the generator can produce a perfect maze",
        "type": "value_error"
      }
    ]
  }
}
```

---

### 5.4 `POST /api/v1/maze/validate`

Validates a maze payload and returns basic cell statistics. **Implemented.**

**Request:** a `MazeSpec` object directly (not wrapped):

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

**Response `200` `MazeValidationResponse`:**

```json
{
  "valid": true,
  "rows": 4,
  "cols": 4,
  "walkable_cells": 11,
  "wall_cells": 5
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `valid` | `true` | Present for a schema-valid maze |
| `rows` | integer | Number of rows |
| `cols` | integer | Number of columns |
| `walkable_cells` | integer | Count of `0` cells |
| `wall_cells` | integer | Count of `1` cells |

**Errors:** any violation of the `MazeSpec` rules in section 4.2 returns `422
validation_error` (not a `200` with `valid: false`). This includes empty or
ragged grids, non-binary cell values, out-of-bounds or wall endpoints, and
`start == end`.

---

### 5.5 `POST /api/v1/algorithms/solve`

Solves a maze with one algorithm. **Implemented.** All four algorithms
(BFS, DFS, Dijkstra, A\*) run from scratch in `backend/app/algorithms/` and
return the shared contract.

**Request `SolveRequest`:**

```json
{
  "maze": {
    "grid": [
      [0, 0, 1, 0],
      [1, 0, 1, 0],
      [0, 0, 0, 0],
      [0, 1, 1, 0]
    ],
    "start": [0, 0],
    "end": [3, 3]
  },
  "algorithm": "bfs"
}
```

| Field | Type | Constraints |
| --- | --- | --- |
| `maze` | `MazeSpec` | Section 4.2 |
| `algorithm` | `AlgorithmName` | One of `bfs`, `dfs`, `dijkstra`, `astar` |

**Response `200` `SolveResponse`:**

| Field | Type | Definition |
| --- | --- | --- |
| `algorithm` | `AlgorithmName` | Echoes the requested algorithm |
| `found` | boolean | Whether a path from `start` to `end` exists |
| `path` | `Coordinate[]` | See section 4.4; `[]` when not found |
| `visited` | `Coordinate[]` | See section 4.4 |
| `explored_nodes` | integer >= 0 | See section 4.4 |
| `path_length` | integer >= 0 | See section 4.4 |
| `execution_time_ms` | number >= 0 | See section 4.4 |

All four algorithms return exactly this contract. Example response from a real
BFS run on the request maze above (the path/visited/explored/path_length values
are deterministic; `execution_time_ms` is measured per call and varies):

```json
{
  "algorithm": "bfs",
  "found": true,
  "path": [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3]],
  "visited": [
    [0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [2, 0],
    [2, 3], [3, 0], [1, 3], [3, 3], [0, 3]
  ],
  "explored_nodes": 10,
  "path_length": 6,
  "execution_time_ms": 0.03017900007762364
}
```

**Errors:**

| Status | Code | When |
| --- | --- | --- |
| `422` | `validation_error` | Invalid maze, unknown algorithm, missing field |

---

### 5.6 `POST /api/v1/performance/compare`

Runs the selected algorithms on the same maze and returns one `SolveResponse`
per algorithm. **Implemented.** Each algorithm runs `runs` times on a fresh
copy of the maze grid and reports its measured mean execution time.

**Request `CompareRequest`:**

```json
{
  "maze": {
    "grid": [
      [0, 0, 1, 0],
      [1, 0, 1, 0],
      [0, 0, 0, 0],
      [0, 1, 1, 0]
    ],
    "start": [0, 0],
    "end": [3, 3]
  },
  "algorithms": ["bfs", "dfs", "dijkstra", "astar"],
  "runs": 3
}
```

| Field | Type | Default | Constraints |
| --- | --- | --- | --- |
| `maze` | `MazeSpec` | required | Section 4.2 |
| `algorithms` | `AlgorithmName[]` or omitted | all four, in order `bfs, dfs, dijkstra, astar` | If provided: non-empty and no duplicates; returned in request order |
| `runs` | integer | `1` | `1 <= runs <= 10`; number of timed runs per algorithm |

**Response `200` `CompareResponse`:**

| Field | Type | Definition |
| --- | --- | --- |
| `runs` | integer | Echoes the number of timed runs per algorithm |
| `results` | `SolveResponse[]` | One entry per selected algorithm, in request order |
| `fastest_algorithm` | `AlgorithmName \| null` | Algorithm with the lowest `execution_time_ms`; ties go to the first algorithm in request order |

Timing semantics (implemented):

- Each of the `runs` runs executes the algorithm freshly on the same maze.
- `execution_time_ms` in `results[i]` is the **mean** of the `runs` measured
  durations for that algorithm.
- The other fields (`found`, `path`, `visited`, `explored_nodes`,
  `path_length`) are deterministic algorithm outputs and are identical across
  runs for the same maze.
- A fresh copy of the grid is passed to each call; algorithms must not mutate
  the input grid. Copying happens before timing starts.
- No value is cached or invented; results are computed by real runs. Timing
  varies between machines and runs and is not reproducible to the last digit.

**Errors:**

| Status | Code | When |
| --- | --- | --- |
| `422` | `validation_error` | Invalid maze, empty/duplicate/unknown algorithms, `runs` outside 1..10 |

---

## 6. Current backend implementation register

| Capability | Backend behaviour today |
| --- | --- |
| Health, CORS, error envelope | Working, covered by tests |
| Algorithm catalog | Working, static theoretical metadata |
| Maze generation | Working, randomized depth-first carving, seedable |
| Maze validation | Working, strict schema + statistics |
| Algorithm functions (`bfs`, `dfs`, `dijkstra`, `astar`) | Implemented from scratch with standard library only; unit-tested |
| `POST /algorithms/solve` | Returns real `SolveResponse` with measured `execution_time_ms` |
| `POST /performance/compare` | Returns real per-algorithm results with mean measured time over `runs` |
| Performance values | Produced only by actual timed runs; no caching or hard-coded values in the backend |

## 7. Frontend mock behaviour (development only)

When `VITE_USE_MOCK_API` is not `"false"`, `frontend/src/services/api.ts`
resolves the same function signatures against static fixtures in
`frontend/src/services/mockData.ts`. Mock mode remains the frontend default
until Meaza integrates and verifies the live endpoints in the UI:

- Mock generators always return one fixed 11 × 11 sample maze with loops.
- Mock solve results are precomputed constants embedded as data; no pathfinding
  runs in TypeScript.
- Mock timings are illustrative placeholders and are labelled in the UI as
  "mock" / "not measured".
- The comparison page uses the same mock solve fixtures.

Mock data is **not** part of the API contract's measured results and must never
be copied into documentation or the report as experimental data.

## 8. Contract change checklist

- [ ] Update this document (schemas, semantics, examples, status table).
- [ ] Update backend Pydantic models / routes / tests (`backend/`).
- [ ] Update frontend types and API service (`frontend/src/types/api.ts`,
      `frontend/src/services/`), and mock fixtures if affected.
- [ ] Notify the other developer before changing dependent code.
- [ ] Update `PROGRESS.md` and re-run `pytest`, `npm test`, `npm run typecheck`.
