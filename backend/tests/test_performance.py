"""Tests for the performance comparison service and endpoint."""

import pytest
from fastapi.testclient import TestClient

from app.algorithms import ALGORITHM_REGISTRY
from app.algorithms.base import AlgorithmResult, Coordinate, Grid
from app.models.algorithm import AlgorithmName, CompareRequest
from app.models.maze import MazeSpec
from app.services import performance_service

ALGORITHM_IDS = ["bfs", "dfs", "dijkstra", "astar"]
SOLVE_RESPONSE_KEYS = {
    "algorithm",
    "found",
    "path",
    "visited",
    "explored_nodes",
    "path_length",
    "execution_time_ms",
}


def _maze_spec(maze_payload: dict) -> MazeSpec:
    return MazeSpec.model_validate(maze_payload)


def _expected_fastest(results: list[dict]) -> str:
    lowest_time = min(result["execution_time_ms"] for result in results)
    return next(
        result["algorithm"]
        for result in results
        if result["execution_time_ms"] == lowest_time
    )


class TestCompareEndpoint:
    def test_defaults_compare_all_four_algorithms(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        response = client.post(
            "/api/v1/performance/compare", json={"maze": maze_payload}
        )

        assert response.status_code == 200
        body = response.json()
        assert set(body) == {"runs", "results", "fastest_algorithm"}
        assert body["runs"] == 1
        assert [result["algorithm"] for result in body["results"]] == ALGORITHM_IDS
        for result in body["results"]:
            assert set(result) == SOLVE_RESPONSE_KEYS
            assert result["found"] is True
            assert result["path_length"] == 6
            assert result["execution_time_ms"] >= 0
        assert body["fastest_algorithm"] == _expected_fastest(body["results"])

    def test_honours_requested_order_and_run_count(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        response = client.post(
            "/api/v1/performance/compare",
            json={
                "maze": maze_payload,
                "algorithms": ["astar", "bfs"],
                "runs": 3,
            },
        )

        assert response.status_code == 200
        body = response.json()
        assert body["runs"] == 3
        assert [result["algorithm"] for result in body["results"]] == ["astar", "bfs"]
        assert body["fastest_algorithm"] in {"astar", "bfs"}
        assert body["fastest_algorithm"] == _expected_fastest(body["results"])

    def test_compare_outputs_match_single_solve_outputs(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        comparison = client.post(
            "/api/v1/performance/compare",
            json={"maze": maze_payload, "runs": 2},
        ).json()

        for compared in comparison["results"]:
            solved = client.post(
                "/api/v1/algorithms/solve",
                json={"maze": maze_payload, "algorithm": compared["algorithm"]},
            ).json()
            for field in (
                "found",
                "path",
                "visited",
                "explored_nodes",
                "path_length",
            ):
                assert compared[field] == solved[field]

    def test_compare_reports_no_path_for_all_algorithms(
        self, client: TestClient
    ) -> None:
        maze = {
            "grid": [[0, 1, 0], [0, 1, 0], [0, 1, 0]],
            "start": [0, 0],
            "end": [0, 2],
        }

        response = client.post(
            "/api/v1/performance/compare", json={"maze": maze}
        )

        assert response.status_code == 200
        body = response.json()
        assert body["fastest_algorithm"] in ALGORITHM_IDS
        for result in body["results"]:
            assert result["found"] is False
            assert result["path"] == []
            assert result["path_length"] == 0

    @pytest.mark.parametrize(
        "mutation",
        [
            {"runs": 0},
            {"runs": 11},
            {"algorithms": []},
            {"algorithms": ["bfs", "bfs"]},
            {"algorithms": ["bfs", "unknown"]},
        ],
    )
    def test_invalid_compare_options_return_422(
        self, client: TestClient, maze_payload: dict, mutation: dict
    ) -> None:
        response = client.post(
            "/api/v1/performance/compare",
            json={"maze": maze_payload, **mutation},
        )

        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"

    def test_invalid_compare_maze_returns_422(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        maze_payload["end"] = [3, 1]
        response = client.post(
            "/api/v1/performance/compare", json={"maze": maze_payload}
        )

        assert response.status_code == 422
        body = response.json()
        assert body["error"]["code"] == "validation_error"
        assert any(issue["field"].startswith("maze") for issue in body["error"]["details"])


class TestPerformanceService:
    def test_reports_mean_of_measured_runs(
        self, monkeypatch: pytest.MonkeyPatch, maze_payload: dict
    ) -> None:
        calls = 0

        def fake_runner(
            grid: Grid, start: Coordinate, end: Coordinate
        ) -> AlgorithmResult:
            nonlocal calls
            calls += 1
            return AlgorithmResult(
                algorithm="bfs",
                found=True,
                path=[start, end],
                visited=[start, end],
                explored_nodes=2,
                path_length=1,
            )

        # Two runs: 0.002 s and 0.004 s -> mean 0.003 s = 3.0 ms.
        timestamps = iter([1.000, 1.002, 5.000, 5.004])
        monkeypatch.setitem(ALGORITHM_REGISTRY, "bfs", fake_runner)
        monkeypatch.setattr(performance_service, "perf_counter", lambda: next(timestamps))

        response = performance_service.compare_algorithms(
            CompareRequest(
                maze=_maze_spec(maze_payload),
                algorithms=[AlgorithmName.BFS],
                runs=2,
            )
        )

        assert calls == 2
        assert len(response.results) == 1
        assert response.results[0].execution_time_ms == pytest.approx(3.0)
        assert response.runs == 2
        assert response.fastest_algorithm == AlgorithmName.BFS

    def test_ties_break_by_request_order(
        self, monkeypatch: pytest.MonkeyPatch, maze_payload: dict
    ) -> None:
        def make_fake(algorithm: str):
            def fake_runner(
                grid: Grid, start: Coordinate, end: Coordinate
            ) -> AlgorithmResult:
                return AlgorithmResult(
                    algorithm=algorithm,
                    found=True,
                    path=[start, end],
                    visited=[start, end],
                    explored_nodes=2,
                    path_length=1,
                )

            return fake_runner

        monkeypatch.setitem(ALGORITHM_REGISTRY, "astar", make_fake("astar"))
        monkeypatch.setitem(ALGORITHM_REGISTRY, "bfs", make_fake("bfs"))
        monkeypatch.setattr(performance_service, "perf_counter", lambda: 0.0)

        response = performance_service.compare_algorithms(
            CompareRequest(
                maze=_maze_spec(maze_payload),
                algorithms=[AlgorithmName.ASTAR, AlgorithmName.BFS],
                runs=1,
            )
        )

        assert [result.algorithm for result in response.results] == [
            AlgorithmName.ASTAR,
            AlgorithmName.BFS,
        ]
        assert response.fastest_algorithm == AlgorithmName.ASTAR

    def test_each_run_receives_a_fresh_grid_copy(
        self, monkeypatch: pytest.MonkeyPatch, maze_payload: dict
    ) -> None:
        received_grids: list[Grid] = []

        def mutating_runner(
            grid: Grid, start: Coordinate, end: Coordinate
        ) -> AlgorithmResult:
            received_grids.append(grid)
            grid[0][0] = 1
            return AlgorithmResult(
                algorithm="bfs",
                found=True,
                path=[start],
                visited=[start],
                explored_nodes=1,
                path_length=0,
            )

        monkeypatch.setitem(ALGORITHM_REGISTRY, "bfs", mutating_runner)
        request = CompareRequest(
            maze=_maze_spec(maze_payload),
            algorithms=[AlgorithmName.BFS],
            runs=3,
        )

        response = performance_service.compare_algorithms(request)

        assert len(received_grids) == 3
        assert len({id(grid) for grid in received_grids}) == 3
        assert all(grid is not request.maze.grid for grid in received_grids)
        assert all(grid[0][0] == 1 for grid in received_grids)
        assert request.maze.grid[0][0] == 0
        assert response.results[0].execution_time_ms >= 0

    def test_real_comparison_is_deterministic_for_non_timing_fields(
        self, maze_payload: dict
    ) -> None:
        request = CompareRequest(maze=_maze_spec(maze_payload), runs=2)
        first = performance_service.compare_algorithms(request)
        second = performance_service.compare_algorithms(request)

        for first_result, second_result in zip(first.results, second.results):
            assert first_result.algorithm == second_result.algorithm
            assert first_result.found == second_result.found
            assert first_result.path == second_result.path
            assert first_result.visited == second_result.visited
            assert first_result.explored_nodes == second_result.explored_nodes
            assert first_result.path_length == second_result.path_length
            assert first_result.execution_time_ms >= 0
            assert second_result.execution_time_ms >= 0
