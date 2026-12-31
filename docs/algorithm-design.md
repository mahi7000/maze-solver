# Maze Solver — Algorithm Design

**Course:** AASTU SWENG5012 — Advanced Algorithms and Problem Solving
**Owner:** Mahi (backend & algorithms)
**Status:** all four algorithms and the performance comparison service
implemented from scratch and tested (backend Milestone 2 complete).
**Last updated:** 2026-12-31

This document defines the algorithm interfaces, the shared data structures,
the implemented procedures, and the theoretical complexity expectations. It
does **not** contain measured results. Actual experimental results will be
collected in Milestone 4 and recorded separately, with the
machine/environment details and the exact methodology used.

---

## 1. Scope and ground rules

- Four algorithms: **BFS**, **DFS**, **Dijkstra**, and **A\***.
- Each lives in its own module under `backend/app/algorithms/`:
  `bfs.py`, `dfs.py`, `dijkstra.py`, `astar.py`.
- No external pathfinding library, no `networkx`, no borrowed solver code.
- Standard library only (`collections.deque`, `heapq`, `dataclasses`, `typing`).
- Algorithm modules **must not** import FastAPI, Pydantic, route modules, or
  services. They accept plain grids/tuples and return an `AlgorithmResult`.
- Algorithms must **not mutate** the input grid. They may read it and build
  their own visited/parent/distance structures.
- One shared output contract (`AlgorithmResult`) so all four algorithms are
  interchangeable at the service/route layer.

---

## 2. Shared interface

Implemented in `backend/app/algorithms/base.py`:

```python
Coordinate = tuple[int, int]          # (row, column), zero-based
Grid = list[list[int]]                # 0 = walkable, 1 = wall

# Canonical neighbour order: up, right, down, left.
DIRECTIONS: tuple[Coordinate, ...] = ((-1, 0), (0, 1), (1, 0), (0, -1))

WALKABLE = 0
WALL = 1

@dataclass
class AlgorithmResult:
    algorithm: str
    found: bool
    path: list[Coordinate] = field(default_factory=list)
    visited: list[Coordinate] = field(default_factory=list)
    explored_nodes: int = 0
    path_length: int = 0

AlgorithmFunction = Callable[[Grid, Coordinate, Coordinate], AlgorithmResult]
```

Function signatures (one per module):

```python
# bfs.py
def bfs(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult: ...

# dfs.py
def dfs(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult: ...

# dijkstra.py
def dijkstra(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult: ...

# astar.py
def manhattan_distance(a: Coordinate, b: Coordinate) -> int: ...
def astar(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult: ...
```

`app/algorithms/__init__.py` exposes `ALGORITHM_REGISTRY`:

```python
ALGORITHM_REGISTRY = {
    "bfs": bfs.bfs,
    "dfs": dfs.dfs,
    "dijkstra": dijkstra.dijkstra,
    "astar": astar.astar,
}
```

The API layer validates input via `MazeSpec`, so algorithm implementations can
assume: rectangular grid, values `0`/`1`, `start`/`end` in bounds and walkable,
`start != end`. Implementations may still handle `start == end` defensively
(return `found=True`, `path=[start]`, `path_length=0`).

---

## 3. Input, neighbours, and shared metric definitions

- Nodes `V` = grid cells; edges `E` = adjacent walkable pairs. Each cell has at
  most 4 neighbours (`E <= 4V`, and `E = O(V)` on a grid).
- Neighbour expansion order is always the canonical
  `DIRECTIONS = (up, right, down, left)` so results are reproducible and
  comparisons are fair. For a LIFO stack, neighbours are pushed in reverse
  order so the first popped neighbour is `up`.
- Cells outside the grid and cells with value `1` are never entered.

Definitions fixed by `docs/api-contract.md` section 4.4:

| Field | Meaning |
| --- | --- |
| `visited` | Nodes discovered (added to the visited set), in discovery order; includes `start`, and includes `end` when found. |
| `explored_nodes` | Nodes removed from the frontier and expanded (including the goal when expanded). |
| `path` | Ordered coordinates from `start` to `end` inclusive when found; `[]` otherwise. |
| `path_length` | `len(path) - 1` when found; `0` otherwise. |
| `execution_time_ms` | Added by the API layer (not the algorithm) as the wall-clock duration of the algorithm call only. |

Notes:

- Discovery is marked when a node enters the frontier (enqueued/pushed), not
  when it is expanded. A node therefore appears in `visited` at most once.
- "Explored" is a subset of "discovered": some discovered nodes may still be
  in the frontier when the goal is reached, so generally
  `explored_nodes <= len(visited)`.
- When the goal is found, the search stops as soon as the goal is expanded
  (popped), not earlier; this keeps `explored_nodes` consistent across all four
  algorithms. The goal is already in `visited` because it was discovered when
  pushed.

---

## 4. Complexity expectations

Theoretical bounds (`V` = grid cells, `E` = adjacency edges; `E = O(V)`):

| Algorithm | Frontier / main structure | Time | Space | Shortest path? |
| --- | --- | --- | --- | --- |
| BFS | FIFO queue (`collections.deque`) | `O(V + E)` → `O(V)` on grid | `O(V)` | Yes (unweighted) |
| DFS | LIFO stack (`list`) | `O(V + E)` → `O(V)` on grid | `O(V)` worst case | No |
| Dijkstra | Binary min-heap (`heapq`) | `O((V + E) log V)` → `O(V log V)` on grid | `O(V)` on grid | Yes |
| A\* | Binary min-heap + Manhattan heuristic | `O(E log V)` worst case | `O(V)` on grid | Yes (admissible/consistent heuristic) |

Space notes:

- BFS/DFS/visited structures hold at most `V` nodes; parent pointers and the
  result lists also hold at most `V` entries → `O(V)`.
- Dijkstra with lazy deletion (no decrease-key) can keep stale heap entries;
  on a bounded-degree grid the heap holds `O(E) = O(V)` entries. On an
  arbitrary graph this would be `O(E)` heap space.
- A\* with a consistent heuristic on a four-neighbour grid expands each node
  once; g-scores, closed set, parent pointers and heap are `O(V)`.

These are expectations for implementation and analysis, not measured claims.
The theoretical strings exposed by `GET /api/v1/algorithms` match this table.

---

## 5. Per-algorithm design

### 5.1 Breadth-First Search — `bfs.py`

**Data structures**
- `queue = deque([start])` — FIFO frontier.
- `visited = [start]` (discovery order) and `seen = {start}`.
- `parent: dict[Coordinate, Coordinate | None] = {start: None}`.
- `explored = 0`.

**Procedure**
1. Mark `start` visited/discovered; enqueue it.
2. While queue non-empty:
   - `node = popleft()`; `explored += 1`.
   - If `node == end`: stop (found).
   - For each `(dr, dc)` in `DIRECTIONS`:
     - Compute neighbour; skip if out of bounds, wall, or already `seen`.
     - Mark seen, append to `visited`, set `parent[neighbour] = node`,
       enqueue neighbour.
3. If goal was reached, rebuild `path` by following `parent` from `end` back to
   `start` and reversing. `path_length = len(path) - 1`.
4. If the queue empties without expanding the goal: `found=False`,
   `path=[]`, `path_length=0`.

**Why it works / complexity**
- BFS processes nodes in non-decreasing order of edge distance from `start`.
  The first time the goal is discovered/expanded, it is at minimum distance.
- Each node enters the queue once and each adjacency is inspected once:
  `O(V + E)` time, `O(V)` additional space.
- Complete on finite grids.

**Edge cases**
- No path: explore the entire reachable component and return `found=False`.
- Only one walkable cell (`start`/`end` would be equal; rejected by API).

---

### 5.2 Depth-First Search — `dfs.py`

**Data structures**
- `stack = [start]` — LIFO frontier; explicit stack avoids Python recursion
  limits (grids can have up to `101 × 101 = 10201` cells).
- `visited = [start]`, `seen = {start}`.
- `parent = {start: None}`.
- `explored = 0`.

**Procedure**
1. Mark `start` discovered; push it.
2. While stack non-empty:
   - `node = pop()`; `explored += 1`.
   - If `node == end`: stop (found).
   - For each neighbour direction in **reversed** `DIRECTIONS` (left, down,
     right, up):
     - Compute neighbour; skip if invalid, wall, or already `seen`.
     - Mark seen immediately when pushed, append to `visited`, set
       `parent[neighbour] = node`, push neighbour.
   - Because neighbours are pushed in reverse canonical order, the next node
     popped from the top of the stack is the first valid neighbour in
     canonical order (up, right, down, left).
3. Rebuild path from `parent` pointers if found; otherwise `found=False`,
   `path=[]`, `path_length=0`.

**Why it works / complexity**
- Explores as deep as possible along the most recently discovered branch
  before backtracking, matching recursive DFS with neighbours visited in
  canonical order.
- Marking `seen` on push prevents duplicate entries on the stack and makes the
  search complete on finite graphs.
- Each node is pushed once, each edge inspected once: `O(V + E)` time.
  Worst-case stack size is `O(V)`; all structures are `O(V)`.
- **Not optimal:** the parent chain returns the first path found, which can be
  longer than the shortest path (especially on mazes with loops or open
  areas). On a perfect maze the simple path is unique, so DFS's path length
  equals BFS's there; differences appear in visited/explored counts and in
  loopy/open mazes.

---

### 5.3 Dijkstra's Algorithm — `dijkstra.py`

**Data structures**
- `dist: dict[Coordinate, int] = {start: 0}` — best known cost from start.
- `parent = {start: None}`.
- `heap: list[tuple[int, int, Coordinate]]` — entries `(distance, counter,
  node)`; `heapq` min-heap. The monotonically increasing `counter` breaks ties
  deterministically and avoids comparing coordinates.
- `visited = [start]`, `seen = {start}` (discovery order).
- `closed: set[Coordinate]` — nodes already expanded; `explored = 0`.

**Procedure**
1. Push `(0, 0, start)`; counter = 1.
2. While heap non-empty:
   - Pop `(d, _, node)`.
   - If `node in closed`: skip (stale duplicate entry).
   - Add to `closed`; `explored += 1`.
   - If `node == end`: stop (found).
   - For each neighbour in `DIRECTIONS`:
     - Skip invalid/wall.
     - `new_distance = d + 1` (every step costs 1).
     - If `new_distance < dist.get(neighbour, ∞)`:
       - Set `dist[neighbour] = new_distance`, `parent[neighbour] = node`.
       - If neighbour not yet in `seen`: add to `seen`, append to `visited`.
       - Push `(new_distance, counter, neighbour)`; increment counter.
3. Rebuild path from parent pointers if found; else `found=False`, `path=[]`.

**Why it works / complexity**
- The min-heap always yields the unexpanded node with the smallest known
  distance; with non-negative weights (here all `1`), that distance is final
  when the node is popped. The goal is optimal when popped.
- With binary heap + lazy deletion: `O((V + E) log V)` time, `O(V)` space on a
  grid (stale heap entries are bounded by `E = O(V)`).
- On unit weights, Dijkstra produces the same shortest-path distance as BFS,
  but with heap overhead. This is expected and useful to discuss in the
  evaluation.

---

### 5.4 A\* Search — `astar.py`

**Heuristic**
- `h(n) = manhattan_distance(n, end) = |r - end_r| + |c - end_c|`.
- Implemented in `astar.py` as a pure helper.

**Why Manhattan distance is admissible and consistent**
- Each move changes row or column by 1, so it changes the Manhattan distance
  to the goal by exactly ±1. Any path from `n` to `end` must take at least
  `h(n)` steps → admissible (never overestimates).
- For adjacent cells `u, v`: `|h(u) - h(v)| <= 1 = cost(u, v)` → consistent.
  Therefore, when a node is popped from the frontier, its `g` value is optimal
  and it does not need to be re-expanded.

**Data structures**
- `g_score: dict[Coordinate, int] = {start: 0}`.
- `parent = {start: None}`.
- `heap: list[tuple[int, int, int, Coordinate]]` — entries
  `(f, g, counter, node)` where `f = g + h`; counter breaks ties
  deterministically; lower `g` is preferred among equal `f` before insertion
  order.
- `visited = [start]`, `seen = {start}` (discovery order).
- `closed: set[Coordinate]`; `explored = 0`.

**Procedure**
1. Push `(h(start), 0, 0, start)`; counter = 1.
2. While heap non-empty:
   - Pop `(f, g, _, node)`.
   - If `node in closed`: skip.
   - Add to `closed`; `explored += 1`.
   - If `node == end`: stop (found).
   - For each neighbour in `DIRECTIONS`:
     - Skip invalid/wall.
     - `tentative_g = g_score[node] + 1`.
     - If `tentative_g < g_score.get(neighbour, ∞)`:
       - Set `g_score[neighbour] = tentative_g`,
         `parent[neighbour] = node`.
       - If neighbour not yet in `seen`: add to `seen`, append to `visited`.
       - Push `(tentative_g + h(neighbour), tentative_g, counter, neighbour)`;
         increment counter.
3. Rebuild path from parent pointers if found; else `found=False`, `path=[]`.

**Complexity**
- Worst case `O(E log V)` time with a binary heap; `O(V)` space on a grid.
- With Manhattan distance on a four-neighbour grid, A\* typically expands fewer
  nodes than Dijkstra/BFS when the goal is in a consistent direction, because
  `f` prioritises nodes toward the goal. The exact counts are measured later,
  never assumed.

---

## 6. Path reconstruction and no-path behaviour

- Parent pointers are set on discovery: `parent[start] = None` and each
  discovered node points to the node from which it was first reached.
- When the goal is expanded, follow parents from `end` until `None`, reverse,
  and return the list. This yields a simple path from `start` to `end`.
- `path_length = len(path) - 1`; since `start != end`, found paths have length
  at least 1.
- If the frontier empties without reaching the goal: `found=False`, `path=[]`,
  `path_length=0`; `visited` and `explored_nodes` still report the work done on
  the reachable component.

---

## 7. Fair comparison and measurement protocol

### Why comparisons are fair

1. Same validated maze and same start/end for every algorithm.
2. Same canonical neighbour order (`up, right, down, left`) and same
   discovery/expansion definitions.
3. Every algorithm receives a read-only grid and is timed only around the
   pure function call; request parsing/validation/serialisation are excluded.
4. All algorithms return the exact same `SolveResponse` contract.
5. `execution_time_ms` is measured with `time.perf_counter()`; for
   `/performance/compare` with `runs > 1` the reported value is the mean over
   fresh runs and is never cached or invented.
6. The API layer adds timing; `AlgorithmResult` contains no timing fields, so
   algorithms cannot report made-up durations.

### Note: perfect mazes vs. loopy/open mazes

`POST /api/v1/maze/generate` returns a **perfect maze** (a spanning tree), so
there is exactly one simple path between start and end. On those grids BFS,
DFS, Dijkstra, and A\* (when they find the path) all return the same path and
the same `path_length`; the meaningful differences are `visited`,
`explored_nodes`, and `execution_time_ms`. To evaluate path-length differences
for DFS, the benchmark suite should also include mazes with loops or open
areas, or hand-crafted grids (the frontend mock fixture is one such loopy
sample, but mock fixtures are not experimental data).

### Planned measurement protocol (Milestone 4)

1. Choose reproducible inputs: generated mazes across several odd sizes (for
   example 11×11, 21×21, 31×31, 51×51) with fixed seeds, plus loopy/open test
   grids and an unsolvable maze.
2. Record environment: CPU/device, OS, Python version, backend commit.
3. For each algorithm/maze: run via the real compare endpoint or a controlled
   script using the same pure functions, with a fixed `runs` count; report the
   mean and note variability if relevant.
4. Save the raw results (e.g., CSV/JSON under `docs/` or `results/` once
   agreed) and summarise them in the report. Clearly separate measured values
   from theoretical complexity and from frontend mock values.
5. Compare observed trends against the expected complexities and explain
   anomalies (for example, heap overhead on small grids or A\* tie-breaking).

**No performance numbers are recorded in this document yet** — the algorithms
and real timing service are now implemented, but the systematic benchmark
suite has not been run. Frontend mock timings are illustrative placeholders and
must not be cited as results. A single solve response contains a real measured
`execution_time_ms` for that run; it is not a controlled comparison result.

---

## 8. Test plan and implemented tests (Milestone 2)

Tests are owned by Mahi under `backend/tests/` and do not rely on FastAPI
where a pure function test is possible (endpoint tests verify the wiring).
The implemented unit tests in `backend/tests/test_pathfinding.py` cover the
properties below; `backend/tests/test_algorithms.py` and
`backend/tests/test_performance.py` cover the API and comparison semantics.

For each algorithm:
- **Path validity:** consecutive cells in `path` are adjacent, start/end
  match, all cells are walkable and in bounds, path is simple (no repeats).
- **Optimality:** BFS, Dijkstra, A\* return shortest path length; DFS returns a
  valid path (may be longer).
- **Agreement:** BFS and Dijkstra return the same shortest distance on random
  generated mazes.
- **No-path case:** walls isolate end → `found=False`, `path=[]`,
  `path_length=0`, sensible `visited`/`explored_nodes`.
- **Start adjacent to end**, single-corridor grids, mazes with loops/open
  areas, larger generated odd-size mazes (e.g., 21×21, 51×51).
- **Determinism:** identical calls produce identical results (including
  canonical neighbour order).
- **No mutation:** input grid is unchanged after the call.
- **Contract:** returned `AlgorithmResult` has correct `algorithm` name,
  `visited` contains start once and end when found, `explored_nodes <=
  len(visited)`, `path_length == len(path) - 1` when found.
- **Defensive `start == end`** (direct call only; API rejects it): found path
  `[start]`, length 0.

Implemented test coverage includes:
- shared `AlgorithmResult` defaults, `manhattan_distance`, registry keys
  matching `AlgorithmName`;
- valid paths, simple paths, walkable cells, adjacency, and contract fields
  for all four algorithms;
- shortest-path optimality for BFS, Dijkstra, and A\* (including a loopy grid
  where DFS returns a longer path and generated perfect mazes across seeds);
- no-path, adjacent start/end, defensive `start == end`, determinism, and no
  input-grid mutation;
- canonical discovery order checks;
- `POST /algorithms/solve` real responses for all four algorithms, no-path
  responses, invalid maze/algorithm/missing-field `422` errors;
- `POST /performance/compare` default and requested algorithm order, `runs`,
  deterministic outputs matching single solve, no-path comparisons, invalid
  options/maze `422` errors;
- performance service tests for the mean over runs, request-order tie-break,
  fresh grid copy per run, and deterministic non-timing fields.

---

## 9. Current implementation status

| Module | Status | Notes |
| --- | --- | --- |
| `app/algorithms/base.py` | Implemented | `AlgorithmResult`, `Coordinate`, `Grid`, `DIRECTIONS`, `AlgorithmFunction` |
| `app/algorithms/bfs.py` | Implemented | FIFO `deque`, discovery-order visited list, parent pointers; optimal on unweighted grid |
| `app/algorithms/dfs.py` | Implemented | Explicit LIFO stack, reverse-push canonical order, visited set and parent pointers |
| `app/algorithms/dijkstra.py` | Implemented | `heapq` with deterministic counter, lazy deletion via closed set, distance map |
| `app/algorithms/astar.py` | Implemented | `heapq` with `(f, g, counter, node)`, Manhattan heuristic, g-scores, closed set |
| `app/algorithms/__init__.py` | Implemented | `ALGORITHM_REGISTRY` mapping ids to functions |
| Solve route timing wrapper | Implemented | Times only the registry call; returns real solve responses |
| `performance_service.compare_algorithms` | Implemented | Fresh grid copy per run, mean wall-clock time over `runs`, request-order tie-break |
| `POST /performance/compare` | Implemented | Returns one `SolveResponse` per algorithm with measured mean times |

Backend test suite: **108 passed** (`pytest`). Live endpoint verification on
the canonical 4 × 4 maze returned `found=true`, `path_length=6` for all four
algorithms, with `execution_time_ms` measured per call. The frontend still
defaults to mock mode; live frontend integration is Meaza's next step.
