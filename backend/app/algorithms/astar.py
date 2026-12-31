"""A* search module with the Manhattan-distance heuristic.

Implementation
--------------
- Frontier: min-priority queue (``heapq``) of ``(f, g, counter, node)`` where
  ``f(n) = g(n) + h(n)``. Lower ``g`` is preferred among equal ``f``, and the
  counter breaks remaining ties deterministically.
- Cost so far: ``dict[Coordinate, int]`` (``g`` values), initially 0 for start.
- Heuristic: ``manhattan_distance(node, end)``, admissible and consistent on a
  4-neighbour grid because each move changes the Manhattan distance by at most 1.
- Closed set: consistent heuristic means a node's ``g`` value is final when
  popped, so each node is expanded at most once.
- Parent pointers for path reconstruction.
- Neighbours are expanded in the canonical ``DIRECTIONS`` order
  (up, right, down, left).
- The search stops when the goal is popped and expanded.

Complexity (V = number of grid cells, E = adjacency edges; E <= 4V)
-------------------------------------------------------------------
- Time:  O(E log V) worst case with a binary heap and a consistent heuristic
  (no node needs to be re-expanded). On an open grid the heuristic often
  reduces the number of expanded nodes substantially compared with Dijkstra.
- Space: O(V) for g-scores, parent pointers, closed/visited sets, heap and
  result lists.

Properties
----------
- Complete on finite grids with non-negative edge costs.
- Optimal when the heuristic is admissible (and efficient with a consistent
  heuristic, which Manhattan distance is on a uniform 4-neighbour grid).
"""

import heapq

from app.algorithms.base import (
    DIRECTIONS,
    WALKABLE,
    AlgorithmResult,
    Coordinate,
    Grid,
)

ALGORITHM_NAME = "astar"
HEURISTIC_NAME = "manhattan"


def manhattan_distance(a: Coordinate, b: Coordinate) -> int:
    """Return the Manhattan distance between two grid coordinates.

    This is the admissible heuristic used by A*: no 4-neighbour path between
    ``a`` and ``b`` can be shorter than the Manhattan distance.
    """
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def astar(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult:
    """Return a shortest path from ``start`` to ``end`` using A* search.

    Args:
        grid: Rectangular grid where 0 is walkable and 1 is a wall.
        start: ``(row, column)`` start cell (walkable).
        end: ``(row, column)`` destination cell (walkable, different from start).

    Returns:
        An :class:`AlgorithmResult` using the shared contract.
    """
    rows = len(grid)
    cols = len(grid[0])

    g_scores: dict[Coordinate, int] = {start: 0}
    parent: dict[Coordinate, Coordinate | None] = {start: None}
    seen: set[Coordinate] = {start}
    visited: list[Coordinate] = [start]
    closed: set[Coordinate] = set()
    heap: list[tuple[int, int, int, Coordinate]] = [
        (manhattan_distance(start, end), 0, 0, start)
    ]
    counter = 1
    explored_nodes = 0
    found = False

    while heap:
        _, _, _, node = heapq.heappop(heap)
        if node in closed:
            continue

        closed.add(node)
        explored_nodes += 1

        if node == end:
            found = True
            break

        current_g = g_scores[node]
        row, col = node
        for d_row, d_col in DIRECTIONS:
            next_row, next_col = row + d_row, col + d_col
            if not (0 <= next_row < rows and 0 <= next_col < cols):
                continue
            if grid[next_row][next_col] != WALKABLE:
                continue

            neighbour = (next_row, next_col)
            tentative_g = current_g + 1
            previous_g = g_scores.get(neighbour)
            if previous_g is not None and tentative_g >= previous_g:
                continue

            g_scores[neighbour] = tentative_g
            parent[neighbour] = node
            if neighbour not in seen:
                seen.add(neighbour)
                visited.append(neighbour)
            heapq.heappush(
                heap,
                (
                    tentative_g + manhattan_distance(neighbour, end),
                    tentative_g,
                    counter,
                    neighbour,
                ),
            )
            counter += 1

    path: list[Coordinate] = []
    if found:
        current: Coordinate | None = end
        while current is not None:
            path.append(current)
            current = parent[current]
        path.reverse()

    return AlgorithmResult(
        algorithm=ALGORITHM_NAME,
        found=found,
        path=path,
        visited=visited,
        explored_nodes=explored_nodes,
        path_length=len(path) - 1 if found else 0,
    )
