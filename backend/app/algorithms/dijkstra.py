"""Dijkstra's shortest-path algorithm module.

Status: initialization stub (interface only). Implementation is owned by Mahi
and planned for Milestone 2.

Planned implementation
----------------------
- All traversable steps cost 1 (uniform grid), so Dijkstra generalises BFS.
- Frontier: min-priority queue (``heapq``) keyed by ``(distance, counter, node)``;
  the counter keeps heap ordering deterministic when distances tie.
- Distances: ``dict[Coordinate, int]`` initialised to 0 for start and infinity
  for all other cells.
- Visited/expanded set to skip stale heap entries.
- Parent pointers for path reconstruction.
- Expand neighbours in the canonical ``DIRECTIONS`` order (up, right, down, left).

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

from app.algorithms.base import AlgorithmResult, Coordinate, Grid

ALGORITHM_NAME = "dijkstra"


def dijkstra(grid: Grid, start: Coordinate, end: Coordinate) -> AlgorithmResult:
    """Return a minimum-cost path from ``start`` to ``end`` using Dijkstra.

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
        "Dijkstra is not implemented yet. The module interface is ready for Milestone 2."
    )
