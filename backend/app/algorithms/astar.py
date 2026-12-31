"""A* search module with the Manhattan-distance heuristic.

Status: initialization stub (interface only). Implementation is owned by Mahi
and planned for Milestone 2.

Planned implementation
----------------------
- Frontier: min-priority queue (``heapq``) of ``(f, g, counter, node)`` where
  ``f(n) = g(n) + h(n)``. The counter breaks ties deterministically.
- Cost so far: ``dict[Coordinate, int]`` (``g`` values), initially 0 for start.
- Heuristic: ``manhattan_distance(node, end)``, admissible and consistent on a
  4-neighbour grid because each move changes the Manhattan distance by at most 1.
- Parent pointers for path reconstruction.
- Expand neighbours in the canonical ``DIRECTIONS`` order (up, right, down, left).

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

from app.algorithms.base import AlgorithmResult, Coordinate, Grid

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

    Raises:
        NotImplementedError: Until the algorithm is implemented in Milestone 2.
    """
    raise NotImplementedError(
        "A* is not implemented yet. The module interface is ready for Milestone 2."
    )
