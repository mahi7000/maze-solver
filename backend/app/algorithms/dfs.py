"""Depth-First Search (DFS) pathfinding module.

Implementation
--------------
- Frontier: LIFO stack implemented with a Python ``list``.
- Visited tracking: set of discovered nodes; a node is marked when pushed.
- Parent pointers: ``dict[Coordinate, Coordinate | None]`` for path
  reconstruction.
- Neighbours are pushed in reverse of the canonical ``DIRECTIONS`` order
  (up, right, down, left) so the stack pops the next neighbour in canonical
  order.
- The search stops when the goal is removed from the stack and expanded.

Complexity (V = number of grid cells, E = adjacency edges; E <= 4V)
-------------------------------------------------------------------
- Time:  O(V + E) -> O(V) on a 4-neighbour grid. Every cell is pushed at most
  once and every edge is examined at most once.
- Space: O(V) worst case for the stack, visited structure, parent pointers and
  result lists (the stack can hold O(V) frontier cells).

Properties
----------
- Complete on finite graphs when implemented with an explicit visited set.
- Not optimal: the first path found may be much longer than the shortest path.
"""

from app.algorithms.base import (
    DIRECTIONS,
    WALKABLE,
    AlgorithmResult,
    Coordinate,
    Grid,
)

ALGORITHM_NAME = "dfs"


def dfs(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult:
    """Return a path from ``start`` to ``end`` using depth-first traversal.

    Args:
        grid: Rectangular grid where 0 is walkable and 1 is a wall.
        start: ``(row, column)`` start cell (walkable).
        end: ``(row, column)`` destination cell (walkable, different from start).

    Returns:
        An :class:`AlgorithmResult` using the shared contract. The path is not
        guaranteed to be the shortest one.
    """
    rows = len(grid)
    cols = len(grid[0])

    stack: list[Coordinate] = [start]
    seen: set[Coordinate] = {start}
    parent: dict[Coordinate, Coordinate | None] = {start: None}
    visited: list[Coordinate] = [start]
    explored_nodes = 0
    found = False

    while stack:
        node = stack.pop()
        explored_nodes += 1

        if node == end:
            found = True
            break

        row, col = node
        for d_row, d_col in reversed(DIRECTIONS):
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
            stack.append(neighbour)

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
