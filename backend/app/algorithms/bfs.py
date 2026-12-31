"""Breadth-First Search (BFS) pathfinding module.

Status: initialization stub (interface only). Implementation is owned by Mahi
and planned for Milestone 2.

Planned implementation
----------------------
- Frontier: FIFO queue implemented with ``collections.deque``.
- Visited tracking: visited set or boolean matrix; mark a node when enqueued.
- Parent pointers: ``dict[Coordinate, Coordinate]`` for path reconstruction.
- Expand neighbours in the canonical ``DIRECTIONS`` order (up, right, down, left).

Complexity (V = number of grid cells, E = adjacency edges; E <= 4V)
-------------------------------------------------------------------
- Time:  O(V + E) -> O(V) on a 4-neighbour grid. Every cell is enqueued at most
  once and every edge is examined at most once.
- Space: O(V) for the visited structure, parent pointers, queue and result lists.

Properties
----------
- Complete on finite grids.
- Optimal for unweighted graphs: the first time the goal is dequeued/discovered
  it is reached along a shortest path in number of edges.
"""

from app.algorithms.base import AlgorithmResult, Coordinate, Grid

ALGORITHM_NAME = "bfs"


def bfs(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult:
    """Return the shortest path from ``start`` to ``end`` on an unweighted grid.

    Args:
        grid: Rectangular grid where 0 is walkable and 1 is a wall.
        start: ``(row, column)`` start cell (walkable).
        end: ``(row, column)`` destination cell (walkable, different from start).

    Returns:
        An :class:`AlgorithmResult` using the shared contract.

    Raises:
        NotImplementedError: Until the algorithm is implemented in Milestone 2.
    """
    raise NotImplementedError(
        "BFS is not implemented yet. The module interface is ready for Milestone 2."
    )
