"""Tests for the algorithm catalog, solve endpoint and registry helpers."""

import pytest
from fastapi.testclient import TestClient

from app.algorithms import ALGORITHM_REGISTRY, astar, bfs, dijkstra, dfs
from app.algorithms.base import AlgorithmResult
from app.models.algorithm import AlgorithmName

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


class TestAlgorithmCatalog:
    def test_lists_all_four_algorithms_with_metadata(self, client: TestClient) -> None:
        response = client.get("/api/v1/algorithms")

        assert response.status_code == 200
        algorithms = response.json()["algorithms"]
        assert [item["id"] for item in algorithms] == ALGORITHM_IDS
        for item in algorithms:
            assert set(item) == {
                "id",
                "name",
                "description",
                "data_structure",
                "time_complexity",
                "space_complexity",
                "guarantees_shortest_path",
            }
            assert item["name"]
            assert item["description"]
            assert item["data_structure"]
            assert item["time_complexity"].startswith("O(")
            assert item["space_complexity"].startswith("O(")

    def test_shortest_path_guarantees(self, client: TestClient) -> None:
        algorithms = client.get("/api/v1/algorithms").json()["algorithms"]
        guarantees = {item["id"]: item["guarantees_shortest_path"] for item in algorithms}

        assert guarantees == {
            "bfs": True,
            "dfs": False,
            "dijkstra": True,
            "astar": True,
        }


class TestSolveEndpoint:
    @pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
    def test_returns_shared_contract_for_every_algorithm(
        self, client: TestClient, maze_payload: dict, algorithm: str
    ) -> None:
        response = client.post(
            "/api/v1/algorithms/solve",
            json={"maze": maze_payload, "algorithm": algorithm},
        )

        assert response.status_code == 200
        body = response.json()
        assert set(body) == SOLVE_RESPONSE_KEYS
        assert body["algorithm"] == algorithm
        assert body["found"] is True
        assert body["path"][0] == maze_payload["start"]
        assert body["path"][-1] == maze_payload["end"]
        assert body["path_length"] == len(body["path"]) - 1 == 6
        assert body["visited"][0] == maze_payload["start"]
        assert body["explored_nodes"] >= 1
        assert body["explored_nodes"] <= len(body["visited"])
        assert body["execution_time_ms"] >= 0

    @pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
    def test_reports_no_path_honestly(
        self, client: TestClient, algorithm: str
    ) -> None:
        maze = {
            "grid": [[0, 1, 0], [0, 1, 0], [0, 1, 0]],
            "start": [0, 0],
            "end": [0, 2],
        }

        response = client.post(
            "/api/v1/algorithms/solve",
            json={"maze": maze, "algorithm": algorithm},
        )

        assert response.status_code == 200
        body = response.json()
        assert body["found"] is False
        assert body["path"] == []
        assert body["path_length"] == 0
        assert body["explored_nodes"] >= 1
        assert body["visited"][0] == [0, 0]
        assert [0, 2] not in body["visited"]

    def test_solves_a_generated_maze(
        self, client: TestClient
    ) -> None:
        maze = client.post(
            "/api/v1/maze/generate", json={"rows": 21, "cols": 21, "seed": 9}
        ).json()

        response = client.post(
            "/api/v1/algorithms/solve",
            json={"maze": maze, "algorithm": "astar"},
        )

        assert response.status_code == 200
        body = response.json()
        assert body["found"] is True
        assert body["path"][0] == [0, 0]
        assert body["path"][-1] == [20, 20]
        assert body["path_length"] == len(body["path"]) - 1

    def test_invalid_maze_returns_422(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        maze_payload["end"] = [3, 1]  # wall
        response = client.post(
            "/api/v1/algorithms/solve",
            json={"maze": maze_payload, "algorithm": "bfs"},
        )

        assert response.status_code == 422
        body = response.json()
        assert body["error"]["code"] == "validation_error"
        assert any(issue["field"].startswith("maze") for issue in body["error"]["details"])

    def test_unknown_algorithm_returns_422(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        response = client.post(
            "/api/v1/algorithms/solve",
            json={"maze": maze_payload, "algorithm": "greedy"},
        )

        assert response.status_code == 422
        body = response.json()
        assert body["error"]["code"] == "validation_error"
        assert any(issue["field"] == "algorithm" for issue in body["error"]["details"])

    def test_missing_algorithm_returns_422(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        response = client.post("/api/v1/algorithms/solve", json={"maze": maze_payload})

        assert response.status_code == 422
        assert any(
            issue["field"] == "algorithm"
            for issue in response.json()["error"]["details"]
        )


class TestRegistryAndHelpers:
    def test_registry_matches_algorithm_enum(self) -> None:
        assert set(ALGORITHM_REGISTRY) == {name.value for name in AlgorithmName}
        assert ALGORITHM_REGISTRY == {
            "bfs": bfs.bfs,
            "dfs": dfs.dfs,
            "dijkstra": dijkstra.dijkstra,
            "astar": astar.astar,
        }

    @pytest.mark.parametrize(
        ("a", "b", "expected"),
        [
            ((0, 0), (0, 0), 0),
            ((0, 0), (3, 4), 7),
            ((5, 2), (1, 6), 8),
            ((2, 7), (6, 3), 8),
        ],
    )
    def test_manhattan_distance(
        self, a: tuple[int, int], b: tuple[int, int], expected: int
    ) -> None:
        assert astar.manhattan_distance(a, b) == expected

    def test_result_dataclass_defaults(self) -> None:
        result = AlgorithmResult(algorithm="bfs", found=False)

        assert result.path == []
        assert result.visited == []
        assert result.explored_nodes == 0
        assert result.path_length == 0
