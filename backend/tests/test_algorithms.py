"""Tests for algorithm catalog, solve/compare contracts and stubs."""

import pytest
from fastapi.testclient import TestClient

from app.algorithms import ALGORITHM_REGISTRY, astar, bfs, dijkstra, dfs
from app.algorithms.base import AlgorithmResult
from app.models.algorithm import AlgorithmName

ALGORITHM_IDS = ["bfs", "dfs", "dijkstra", "astar"]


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
    def test_unimplemented_algorithm_returns_501(
        self, client: TestClient, maze_payload: dict, algorithm: str
    ) -> None:
        response = client.post(
            "/api/v1/algorithms/solve",
            json={"maze": maze_payload, "algorithm": algorithm},
        )

        assert response.status_code == 501
        body = response.json()
        assert body["error"]["code"] == "not_implemented"
        assert "not implemented" in body["error"]["message"].lower()
        assert "details" not in body["error"]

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


class TestCompareEndpoint:
    def test_compare_returns_501(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        response = client.post(
            "/api/v1/performance/compare",
            json={"maze": maze_payload, "algorithms": ALGORITHM_IDS, "runs": 3},
        )

        assert response.status_code == 501
        body = response.json()
        assert body["error"]["code"] == "not_implemented"
        assert "not implemented" in body["error"]["message"].lower()

    def test_compare_defaults_are_accepted(
        self, client: TestClient, maze_payload: dict
    ) -> None:
        response = client.post(
            "/api/v1/performance/compare", json={"maze": maze_payload}
        )

        assert response.status_code == 501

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


class TestAlgorithmStubs:
    def test_registry_matches_algorithm_enum(self) -> None:
        assert set(ALGORITHM_REGISTRY) == {name.value for name in AlgorithmName}
        assert ALGORITHM_REGISTRY == {
            "bfs": bfs.bfs,
            "dfs": dfs.dfs,
            "dijkstra": dijkstra.dijkstra,
            "astar": astar.astar,
        }

    @pytest.mark.parametrize("algorithm", ALGORITHM_IDS)
    def test_algorithm_stub_raises_not_implemented(self, algorithm: str) -> None:
        grid = [[0, 0], [0, 0]]
        with pytest.raises(NotImplementedError):
            ALGORITHM_REGISTRY[algorithm](grid, (0, 0), (1, 1))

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
