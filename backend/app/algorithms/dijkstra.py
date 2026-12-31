"""Dijkstra's shortest-path algorithm module.

Implementation
--------------
- All traversable steps cost 1 (uniform grid), so Dijkstra generalises BFS.
- Frontier: min-priority queue (``heapq``) keyed by ``(distance, counter, node)``;
  the counter keeps heap ordering deterministic when distances tie.
- Distances: ``dict[Coordinate, int]`` holding the best known cost from start.
- Closed set to skip stale heap entries and avoid expanding a node twice.
- Parent pointers for path reconstruction.
- Neighbours are expanded in the canonical ``DIRECTIONS`` order
  (up, right, down, left).
- The search stops when the goal is popped and expanded.

Complexity (V = number of grid cells, E = adjacency edges; E <= 4V)
-------------------------------------------------------------------
- Time:  O((V + E) log V) with a binary heap and lazy deletion (stale entries
  are skipped when popped). For a grid this is O(V log V).
- Space: O(V) for distances, parent pointers, visited set, heap and results.
  With lazy deletion the heap can temporarily hold O(E) entries; on a grid
  that is still O(V).

Properties
----------
- Complete and optimal for non-negative edge weights.
- On this unweighted four-neighbour grid it returns shortest paths in edges.
"""

import heapq

from app.algorithms.base import (
    DIRECTIONS,
    WALKABLE,
    AlgorithmResult,
    Coordinate,
    Grid,
)

ALGORITHM_NAME = "dijkstra"


def dijkstra(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult:
    """Return a minimum-cost path from ``start`` to ``end`` using Dijkstra.

    Args:
        grid: Rectangular grid where 0 is walkable and 1 is a wall.
        start: ``(row, column)`` start cell (walkable).
        end: ``(row, column)`` destination cell (walkable, different from start).

    Returns:
        An :class:`AlgorithmResult` using the shared contract.
    """
    rows = len(grid)
    cols = len(grid[0])

    distances: dict[Coordinate, int] = {start: 0}
    parent: dict[Coordinate, Coordinate | None] = {start: None}
    seen: set[Coordinate] = {start}
    visited: list[Coordinate] = [start]
    closed: set[Coordinate] = set()
    heap: list[tuple[int, int, Coordinate]] = [(0, 0, start)]
    counter = 1
    explored_nodes = 0
    found = False

    while heap:
        _, _, node = heapq.heappop(heap)
        if node in closed:
            continue

        closed.add(node)
        explored_nodes += 1

        if node == end:
            found = True
            break

        current_distance = distances[node]
        row, col = node
        for d_row, d_col in DIRECTIONS:
            next_row, next_col = row + d_row, col + d_col
            if not (0 <= next_row < rows and 0 <= next_col < cols):
                continue
            if grid[next_row][next_col] != WALKABLE:
                continue

            neighbour = (next_row, next_col)
            new_distance = current_distance + 1
            previous_distance = distances.get(neighbour)
            if previous_distance is not None and new_distance >= previous_distance:
                continue

            distances[neighbour] = new_distance
            parent[neighbour] = node
            if neighbour not in seen:
                seen.add(neighbour)
                visited.append(neighbour)
            heapq.heappush(heap, (new_distance, counter, neighbour))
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
