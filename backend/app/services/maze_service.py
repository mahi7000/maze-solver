"""Maze generation and validation services.

These functions contain no FastAPI-specific code so they can be unit tested
and reused directly. Pathfinding algorithms are intentionally not used here.
"""

import random

from app.models.maze import (
    MazeGenerateRequest,
    MazeSpec,
    MazeValidationResponse,
)


def validate_maze(maze: MazeSpec) -> MazeValidationResponse:
    """Summarise an already validated ``MazeSpec``.

    Structural and semantic checks (rectangular shape, cell values, endpoint
    bounds/walkability) are enforced by the ``MazeSpec`` Pydantic model before
    this function is called. This service computes the response statistics.
    """
    rows = maze.rows
    cols = maze.cols
    total_cells = rows * cols
    walkable_cells = sum(1 for row in maze.grid for cell in row if cell == 0)
    return MazeValidationResponse(
        valid=True,
        rows=rows,
        cols=cols,
        walkable_cells=walkable_cells,
        wall_cells=total_cells - walkable_cells,
    )


def generate_maze(request: MazeGenerateRequest) -> MazeSpec:
    """Generate a random perfect maze using randomized depth-first carving.

    Construction
    ------------
    With odd ``rows`` and ``cols``, the "cells" of the maze live at even
    coordinates ``(2i, 2j)`` and the walls/passages between them live at odd
    coordinates. The grid starts as all walls (1). Starting from cell ``(0, 0)``
    the carver repeatedly moves two cells in a random direction to an unvisited
    cell, opens the wall in between, and continues until all cells are visited.

    The carved passages form a spanning tree over the cell lattice, so:

    - every walkable cell is reachable from every other walkable cell,
    - there is exactly one simple path between ``start`` and ``end``,
    - the maze is solvable and has no loops.

    Randomness comes from a dedicated ``random.Random`` instance, so providing
    ``seed`` reproduces the same maze and generation never touches the global
    random state.

    Args:
        request: Validated generation parameters (odd dimensions 5..101).

    Returns:
        A ``MazeSpec`` with ``start`` at ``(0, 0)`` and ``end`` at
        ``(rows - 1, cols - 1)``.
    """
    rows = request.rows
    cols = request.cols
    rng = random.Random(request.seed)

    grid = [[1] * cols for _ in range(rows)]
    grid[0][0] = 0

    # Two-cell moves between logical maze cells.
    cell_moves = ((-2, 0), (0, 2), (2, 0), (0, -2))
    stack: list[tuple[int, int]] = [(0, 0)]

    while stack:
        row, col = stack[-1]
        candidates: list[tuple[int, int, int, int]] = []
        for d_row, d_col in cell_moves:
            next_row, next_col = row + d_row, col + d_col
            if (
                0 <= next_row < rows
                and 0 <= next_col < cols
                and grid[next_row][next_col] == 1
            ):
                candidates.append((next_row, next_col, d_row, d_col))

        if not candidates:
            stack.pop()
            continue

        next_row, next_col, d_row, d_col = rng.choice(candidates)
        # Open the wall between the current cell and the chosen neighbour.
        grid[row + d_row // 2][col + d_col // 2] = 0
        grid[next_row][next_col] = 0
        stack.append((next_row, next_col))

    return MazeSpec(
        grid=grid,
        start=(0, 0),
        end=(rows - 1, cols - 1),
    )
