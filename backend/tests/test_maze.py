"""Tests for maze validation and random maze generation."""

from collections import deque

import pytest
from fastapi.testclient import TestClient


def _walkable_cells_reachable_from_start(
    grid: list[list[int]], start: tuple[int, int]
) -> set[tuple[int, int]]:
    """Test helper: independently count cells connected to start via walkable steps."""
    rows, cols = len(grid), len(grid[0])
    seen = {start}
    queue = deque([start])
    while queue:
        row, col = queue.popleft()
        for d_row, d_col in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            next_row, next_col = row + d_row, col + d_col
            if (
                0 <= next_row < rows
                and 0 <= next_col < cols
                and grid[next_row][next_col] == 0
                and (next_row, next_col) not in seen
            ):
                seen.add((next_row, next_col))
                queue.append((next_row, next_col))
    return seen


class TestValidateMaze:
    def test_valid_maze_returns_statistics(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        response = client.post("/api/v1/maze/validate", json=maze_payload)

        assert response.status_code == 200
        assert response.json() == {
            "valid": True,
            "rows": 4,
            "cols": 4,
            "walkable_cells": 11,
            "wall_cells": 5,
        }

    @pytest.mark.parametrize(
        ("mutation", "expected_field"),
        [
            ("empty_grid", "grid"),
            ("empty_row", "grid"),
            ("ragged_grid", "grid"),
            ("invalid_cell_value", "grid"),
            ("string_cell", "grid.0.0"),
            ("boolean_cell", "grid.0.0"),
            # Cross-field checks live on the model, so the error location is the body.
            ("start_out_of_bounds", "body"),
            ("start_negative", "body"),
            ("start_on_wall", "body"),
            ("end_on_wall", "body"),
            ("end_out_of_bounds", "body"),
            ("same_start_and_end", "body"),
        ],
    )
    def test_invalid_maze_returns_422_with_details(
        self,
        client: TestClient,
        maze_payload: dict,
        mutation: str,
        expected_field: str,
    ) -> None:
        payload = maze_payload
        if mutation == "empty_grid":
            payload["grid"] = []
        elif mutation == "empty_row":
            payload["grid"] = [[], []]
        elif mutation == "ragged_grid":
            payload["grid"][1] = [1, 1]
        elif mutation == "invalid_cell_value":
            payload["grid"][0][0] = 2
        elif mutation == "string_cell":
            payload["grid"][0][0] = "0"
        elif mutation == "boolean_cell":
            payload["grid"][0][0] = True
        elif mutation == "start_out_of_bounds":
            payload["start"] = [4, 0]
        elif mutation == "start_negative":
            payload["start"] = [-1, 0]
        elif mutation == "start_on_wall":
            payload["start"] = [1, 0]  # wall in the canonical maze
        elif mutation == "end_on_wall":
            payload["end"] = [3, 1]
        elif mutation == "end_out_of_bounds":
            payload["end"] = [0, 4]
        elif mutation == "same_start_and_end":
            payload["end"] = payload["start"]

        response = client.post("/api/v1/maze/validate", json=payload)

        assert response.status_code == 422
        body = response.json()
        assert body["error"]["code"] == "validation_error"
        assert body["error"]["message"] == "Request validation failed."
        details = body["error"]["details"]
        assert isinstance(details, list) and details
        for issue in details:
            assert set(issue) == {"field", "message", "type"}
        assert expected_field in {issue["field"] for issue in details}

    def test_missing_field_returns_422(self, client: TestClient, maze_payload: dict) -> None:
        del maze_payload["end"]
        response = client.post("/api/v1/maze/validate", json=maze_payload)

        assert response.status_code == 422
        details = response.json()["error"]["details"]
        assert any(issue["field"] == "end" for issue in details)


class TestGenerateMaze:
    def test_generated_maze_is_well_formed(self, client: TestClient) -> None:
        response = client.post(
            "/api/v1/maze/generate", json={"rows": 11, "cols": 13, "seed": 7}
        )

        assert response.status_code == 200
        maze = response.json()
        assert set(maze) == {"grid", "start", "end"}
        grid = maze["grid"]
        assert len(grid) == 11
        assert all(len(row) == 13 for row in grid)
        assert all(cell in (0, 1) for row in grid for cell in row)
        assert maze["start"] == [0, 0]
        assert maze["end"] == [10, 12]
        assert grid[0][0] == 0
        assert grid[10][12] == 0

    def test_generated_maze_is_solvable_and_every_walkable_cell_is_connected(
        self, client: TestClient
    ) -> None:
        response = client.post(
            "/api/v1/maze/generate", json={"rows": 21, "cols": 21, "seed": 123}
        )
        maze = response.json()
        grid = maze["grid"]
        start = tuple(maze["start"])

        reachable = _walkable_cells_reachable_from_start(grid, start)
        walkable = {
            (r, c)
            for r, row in enumerate(grid)
            for c, cell in enumerate(row)
            if cell == 0
        }

        assert tuple(maze["end"]) in reachable
        assert reachable == walkable  # perfect maze: no isolated walkable cells
        # A perfect maze is a tree: number of walkable cells - 1 passages.
        passage_pairs = 0
        for row, col in walkable:
            if (row + 1, col) in walkable:
                passage_pairs += 1
            if (row, col + 1) in walkable:
                passage_pairs += 1
        assert passage_pairs == len(walkable) - 1

    def test_same_seed_produces_same_maze(self, client: TestClient) -> None:
        request = {"rows": 11, "cols": 11, "seed": 2025}
        first = client.post("/api/v1/maze/generate", json=request).json()
        second = client.post("/api/v1/maze/generate", json=request).json()

        assert first == second

    def test_different_seeds_produce_different_mazes(self, client: TestClient) -> None:
        first = client.post(
            "/api/v1/maze/generate", json={"rows": 11, "cols": 11, "seed": 1}
        ).json()
        second = client.post(
            "/api/v1/maze/generate", json={"rows": 11, "cols": 11, "seed": 2}
        ).json()

        assert first["grid"] != second["grid"]

    def test_empty_request_uses_default_dimensions(self, client: TestClient) -> None:
        response = client.post("/api/v1/maze/generate", json={})

        assert response.status_code == 200
        maze = response.json()
        assert len(maze["grid"]) == 15
        assert all(len(row) == 15 for row in maze["grid"])

    def test_generated_maze_passes_validate_endpoint(self, client: TestClient) -> None:
        maze = client.post(
            "/api/v1/maze/generate", json={"rows": 9, "cols": 9, "seed": 5}
        ).json()
        response = client.post("/api/v1/maze/validate", json=maze)

        assert response.status_code == 200
        stats = response.json()
        assert stats["valid"] is True
        assert stats["rows"] == 9
        assert stats["cols"] == 9
        assert stats["walkable_cells"] + stats["wall_cells"] == 81

    @pytest.mark.parametrize(
        "payload",
        [
            {"rows": 10, "cols": 11},
            {"rows": 11, "cols": 10},
            {"rows": 3, "cols": 5},
            {"rows": 5, "cols": 3},
            {"rows": 103, "cols": 5},
            {"rows": 5, "cols": 103},
            {"rows": 5, "cols": 5, "seed": -1},
        ],
    )
    def test_invalid_generation_parameters_return_422(
        self, client: TestClient, payload: dict
    ) -> None:
        response = client.post("/api/v1/maze/generate", json=payload)

        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
