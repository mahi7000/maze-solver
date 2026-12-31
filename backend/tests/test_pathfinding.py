"""Pure unit tests for BFS, DFS, Dijkstra and A*."""

from collections import deque
from copy import deepcopy

import pytest

from app.algorithms import astar, bfs, dijkstra, dfs
from app.algorithms.base import AlgorithmResult, Coordinate, Grid
from app.models.maze import MazeGenerateRequest
from app.services.maze_service import generate_maze

ALGORITHM_IDS = ["bfs", "dfs", "dijkstra", "astar"]
OPTIMAL_ALGORITHMS = ["bfs", "dijkstra", "astar"]
RUNNERS = {
    "bfs": bfs.bfs,
    "dfs": dfs.dfs,
    "dijkstra": dijkstra.dijkstra,
    "astar": astar.astar,
}

CANONICAL_GRID: Grid = [
    [0, 0, 1, 0],
    [1, 0, 1, 0],
    [0, 0, 0, 0],
    [0, 1, 1, 0],
]
CANONICAL_START: Coordinate = (0, 0)
CANONICAL_END: Coordinate = (3, 3)

# A looped grid where DFS's depth-first choice is longer than the shortest path.
LOOPY_GRID: Grid = [
    [0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0],
    [0, 1, 0, 1, 0, 1],
    [0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 0],
]
LOOPY_START: Coordinate = (0, 0)
LOOPY_END: Coordinate = (5, 5)

NO_PATH_GRID: Grid = [
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
]
NO_PATH_START: Coordinate = (0, 0)
NO_PATH_END: Coordinate = (0, 2)

OPEN_GRID: Grid = [[0] * 5 for _ in range(5)]


def reference_shortest_distance(
    grid: Grid, start: Coordinate, end: Coordinate
) -> int | None:
    """Independent BFS helper used only to compute expected shortest distances."""
    rows, cols = len(grid), len(grid[0])
    queue: deque[tuple[Coordinate, int]] = deque([(start, 0)])
    seen = {start}
    while queue:
        (row, col), distance = queue.popleft()
        if (row, col) == end:
            return distance
        for d_row, d_col in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            next_row, next_col = row + d_row, col + d_col
            if (
                0 <= next_row < rows
                and 0 <= next_col < cols
                and grid[next_row][next_col] == 0
                and (next_row, next_col) not in seen
            ):
                seen.add((next_row, next_col))
                queue.append(((next_row, next_col), distance + 1))
    return None


def assert_valid_result(
    result: AlgorithmResult,
    grid: Grid,
    start: Coordinate,
    end: Coordinate,
) -> None:
    """Check every invariant of the shared result contract."""
    rows, cols = len(grid), len(grid[0])

    assert result.algorithm in ALGORITHM_IDS
    assert result.visited, "start should always be discovered"
    assert result.visited[0] == start
    assert len(set(result.visited)) == len(result.visited), "visited has duplicates"
    for row, col in result.visited:
        assert 0 <= row < rows and 0 <= col < cols
        assert grid[row][col] == 0
    assert result.explored_nodes >= 1
    assert result.explored_nodes <= len(result.visited)

    if result.found:
        assert result.path[0] == start
        assert result.path[-1] == end
        assert len(set(result.path)) == len(result.path), "path is not simple"
        for row, col in result.path:
            assert 0 <= row < rows and 0 <= col < cols
            assert grid[row][col] == 0
        for (r1, c1), (r2, c2) in zip(result.path, result.path[1:]):
            assert abs(r1 - r2) + abs(c1 - c2) == 1
        assert result.path_length == len(result.path) - 1
        assert end in result.visited
    else:
        assert result.path == []
        assert result.path_length == 0
        assert end not in result.visited


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_finds_valid_path_on_canonical_maze(algorithm: str) -> None:
    result = RUNNERS[algorithm](CANONICAL_GRID, CANONICAL_START, CANONICAL_END)

    assert_valid_result(result, CANONICAL_GRID, CANONICAL_START, CANONICAL_END)
    assert result.algorithm == algorithm
    assert result.found is True
    assert result.path_length == 6


@pytest.mark.parametrize("algorithm", OPTIMAL_ALGORITHMS)
def test_optimal_algorithms_find_shortest_path(algorithm: str) -> None:
    result = RUNNERS[algorithm](LOOPY_GRID, LOOPY_START, LOOPY_END)

    assert_valid_result(result, LOOPY_GRID, LOOPY_START, LOOPY_END)
    assert result.found is True
    expected = reference_shortest_distance(LOOPY_GRID, LOOPY_START, LOOPY_END)
    assert result.path_length == expected == 10


def test_dfs_can_return_a_longer_path_than_shortest() -> None:
    result = dfs.dfs(LOOPY_GRID, LOOPY_START, LOOPY_END)
    shortest = bfs.bfs(LOOPY_GRID, LOOPY_START, LOOPY_END)

    assert_valid_result(result, LOOPY_GRID, LOOPY_START, LOOPY_END)
    assert_valid_result(shortest, LOOPY_GRID, LOOPY_START, LOOPY_END)
    assert shortest.path_length == 10
    assert result.path_length == 14
    assert result.path_length > shortest.path_length


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_reports_no_path_for_disconnected_maze(algorithm: str) -> None:
    result = RUNNERS[algorithm](NO_PATH_GRID, NO_PATH_START, NO_PATH_END)

    assert_valid_result(result, NO_PATH_GRID, NO_PATH_START, NO_PATH_END)
    assert result.found is False
    assert set(result.visited) == {(0, 0), (1, 0), (2, 0)}
    assert result.explored_nodes == 3


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_start_adjacent_to_end(algorithm: str) -> None:
    grid: Grid = [[0, 0, 0]]
    result = RUNNERS[algorithm](grid, (0, 0), (0, 1))

    assert_valid_result(result, grid, (0, 0), (0, 1))
    assert result.found is True
    assert result.path == [(0, 0), (0, 1)]
    assert result.path_length == 1
    assert result.visited == [(0, 0), (0, 1)]
    assert result.explored_nodes == 2


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_start_equals_end_defensively_returns_trivial_path(algorithm: str) -> None:
    grid: Grid = [[0, 0], [0, 0]]
    result = RUNNERS[algorithm](grid, (0, 0), (0, 0))

    assert_valid_result(result, grid, (0, 0), (0, 0))
    assert result.found is True
    assert result.path == [(0, 0)]
    assert result.path_length == 0
    assert result.explored_nodes == 1


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_result_is_deterministic(algorithm: str) -> None:
    first = RUNNERS[algorithm](LOOPY_GRID, LOOPY_START, LOOPY_END)
    second = RUNNERS[algorithm](LOOPY_GRID, LOOPY_START, LOOPY_END)

    assert first == second


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_grid_is_not_mutated(algorithm: str) -> None:
    grid = deepcopy(LOOPY_GRID)
    before = deepcopy(grid)

    RUNNERS[algorithm](grid, LOOPY_START, LOOPY_END)

    assert grid == before


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_neighbours_are_discovered_in_canonical_order_from_start(algorithm: str) -> None:
    # On an open 3x3 grid, BFS/Dijkstra discover right then down from (0, 0);
    # DFS records discovery in reverse-push order (left, down, right, up) but
    # its stack pops up first. All orders must stay deterministic.
    grid: Grid = [[0] * 3 for _ in range(3)]
    result = RUNNERS[algorithm](grid, (0, 0), (2, 2))

    assert_valid_result(result, grid, (0, 0), (2, 2))
    if algorithm in {"bfs", "dijkstra"}:
        assert result.visited[:3] == [(0, 0), (0, 1), (1, 0)]
    elif algorithm == "astar":
        # Both children have the same g, f and discovery position; canonical
        # direction order means right is appended before down.
        assert result.visited[:3] == [(0, 0), (0, 1), (1, 0)]
    else:
        assert result.visited[:3] == [(0, 0), (1, 0), (0, 1)]


@pytest.mark.parametrize(
    ("rows", "cols", "seed"),
    [(11, 11, 1), (15, 15, 42), (21, 21, 123)],
)
def test_all_algorithms_solve_generated_perfect_mazes_optimally(
    rows: int, cols: int, seed: int
) -> None:
    maze = generate_maze(MazeGenerateRequest(rows=rows, cols=cols, seed=seed))
    grid = maze.grid
    start = tuple(maze.start)
    end = tuple(maze.end)
    expected_distance = reference_shortest_distance(grid, start, end)
    assert expected_distance is not None

    for algorithm in ALGORITHM_IDS:
        result = RUNNERS[algorithm](grid, start, end)

        assert_valid_result(result, grid, start, end)
        assert result.found is True
        # A perfect maze has one simple path, so even DFS follows it.
        assert result.path_length == expected_distance


@pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
def test_astar_heuristic_helper_is_admissible_on_open_grid(algorithm: str) -> None:
    # Guard against accidental overestimation: h(start) must not exceed the
    # true shortest distance on the open test grid.
    actual = RUNNERS[algorithm](OPEN_GRID, (0, 0), (4, 4))
    assert actual.found is True
    assert actual.path_length == 8
    assert astar.manhattan_distance((0, 0), (4, 4)) == 8
