"""Depth-First Search (DFS) pathfinding module.

Status: initialization stub (interface only). Implementation is owned by Mahi
and planned for Milestone 2.

Planned implementation
----------------------
- Frontier: LIFO stack implemented with a Python ``list``.
- Visited tracking: visited set or boolean matrix; mark a node when pushed.
- Parent pointers: ``dict[Coordinate, Coordinate]`` for path reconstruction.
- Expand neighbours in the canonical ``DIRECTIONS`` order (up, right, down, left).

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

from app.algorithms.base import AlgorithmResult, Coordinate, Grid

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

    Raises:
        NotImplementedError: Until the algorithm is implemented in Milestone 2.
    """
    raise NotImplementedError(
        "DFS is not implemented yet. The module interface is ready for Milestone 2."
    )
