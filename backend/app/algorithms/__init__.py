"""Pathfinding algorithm package.

Exposes the shared result type and a registry mapping API algorithm ids to
their pure algorithm functions. Algorithm modules never import FastAPI or
Pydantic; callers pass plain grids and coordinates.
"""

from app.algorithms import astar, bfs, dijkstra, dfs
from app.algorithms.base import (
    DIRECTIONS,
    WALKABLE,
    WALL,
    AlgorithmFunction,
    AlgorithmResult,
    Coordinate,
    Grid,
)

ALGORITHM_REGISTRY: dict[str, AlgorithmFunction] = {
    "bfs": bfs.bfs,
    "dfs": dfs.dfs,
    "dijkstra": dijkstra.dijkstra,
    "astar": astar.astar,
}

__all__ = [
    "ALGORITHM_REGISTRY",
    "AlgorithmFunction",
    "AlgorithmResult",
    "Coordinate",
    "DIRECTIONS",
    "Grid",
    "WALKABLE",
    "WALL",
    "astar",
    "bfs",
    "dijkstra",
    "dfs",
]
