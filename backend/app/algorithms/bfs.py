"""Breadth-First Search (BFS) pathfinding module.

Implementation
--------------
- Frontier: FIFO queue implemented with ``collections.deque``.
- Visited tracking: set of discovered nodes; a node is marked when enqueued.
- Parent pointers: ``dict[Coordinate, Coordinate | None]`` for path
  reconstruction.
- Neighbours are expanded in the canonical ``DIRECTIONS`` order
  (up, right, down, left).
- The search stops when the goal is removed from the queue and expanded.

Complexity (V = number of grid cells, E = adjacency edges; E <= 4V)
-------------------------------------------------------------------
- Time:  O(V + E) -> O(V) on a 4-neighbour grid. Every cell is enqueued at most
  once and every edge is examined at most once.
- Space: O(V) for the visited structure, parent pointers, queue and result lists.

Properties
----------
- Complete on finite grids with an explicit visited set.
- Optimal for unweighted graphs: nodes are expanded in non-decreasing order of
  edge distance from start, so the goal is reached along a shortest path.
"""

from collections import deque

from app.algorithms.base import (
    DIRECTIONS,
    WALKABLE,
    AlgorithmResult,
    Coordinate,
    Grid,
)

ALGORITHM_NAME = "bfs"


def bfs(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult:
    """Return the shortest path from ``start`` to ``end`` on an unweighted grid.

    Args:
        grid: Rectangular grid where 0 is walkable and 1 is a wall.
        start: ``(row, column)`` start cell (walkable).
        end: ``(row, column)`` destination cell (walkable, different from start).

    Returns:
        An :class:`AlgorithmResult` using the shared contract.
    """
    rows = len(grid)
    cols = len(grid[0])

    queue: deque[Coordinate] = deque([start])
    seen: set[Coordinate] = {start}
    parent: dict[Coordinate, Coordinate | None] = {start: None}
    visited: list[Coordinate] = [start]
    explored_nodes = 0
    found = False

    while queue:
        node = queue.popleft()
        explored_nodes += 1

        if node == end:
            found = True
            break

        row, col = node
        for d_row, d_col in DIRECTIONS:
            next_row, next_col = row + d_row, col + d_col
            if not (0 <= next_row < rows and 0 <= next_col < cols):
                continue
            if grid[next_row][next_col] != WALKABLE:
                continue

            neighbour = (next_row, next_col)
            if neighbour in seen:
                continue

            seen.add(neighbour)
            visited.append(neighbour)
            parent[neighbour] = node
            queue.append(neighbour)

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
