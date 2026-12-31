"""Shared types and constants for pathfinding algorithms.

The algorithm modules depend only on Python's standard library and this file;
they have no knowledge of FastAPI, Pydantic, or HTTP. That keeps them easy to
test in isolation and safe to reuse anywhere.
"""

from collections.abc import Callable
from dataclasses import dataclass, field

Coordinate = tuple[int, int]
Grid = list[list[int]]

# Canonical neighbour order used by every algorithm: up, right, down, left.
# Keeping the order identical makes visited orders and tie-breaking comparable.
DIRECTIONS: tuple[Coordinate, ...] = ((-1, 0), (0, 1), (1, 0), (0, -1))

WALKABLE = 0
WALL = 1


@dataclass
class AlgorithmResult:
    """Algorithm output without timing.

    Timing is measured by the API/service layer around the algorithm call so
    that algorithms stay pure and benchmark timing includes only the search.

    Attributes:
        algorithm: Identifier of the algorithm that produced this result.
        found: Whether a path from start to end exists.
        path: Ordered cells from start to end inclusive, or ``[]`` when not found.
        visited: Cells discovered (added to the visited set), in discovery order.
        explored_nodes: Cells removed from the frontier and expanded.
        path_length: Number of edges in ``path`` (0 when not found).
    """

    algorithm: str
    found: bool
    path: list[Coordinate] = field(default_factory=list)
    visited: list[Coordinate] = field(default_factory=list)
    explored_nodes: int = 0
    path_length: int = 0


AlgorithmFunction = Callable[[Grid, Coordinate, Coordinate], AlgorithmResult]
