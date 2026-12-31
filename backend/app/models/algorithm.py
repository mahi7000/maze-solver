"""Schemas and static metadata for the pathfinding algorithms."""

from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.maze import MazeSpec


class AlgorithmName(StrEnum):
    """Identifiers accepted by the API for the four supported algorithms."""

    BFS = "bfs"
    DFS = "dfs"
    DIJKSTRA = "dijkstra"
    ASTAR = "astar"


class AlgorithmInfo(BaseModel):
    """Metadata describing one algorithm.

    Complexity values are theoretical, not measured timings.
    """

    id: AlgorithmName
    name: str
    description: str
    data_structure: str
    time_complexity: str
    space_complexity: str
    guarantees_shortest_path: bool


class AlgorithmsResponse(BaseModel):
    """Response for listing the supported algorithms."""

    algorithms: list[AlgorithmInfo]


class SolveRequest(BaseModel):
    """Request body for solving a maze with one algorithm."""

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "maze": {
                    "grid": [
                        [0, 0, 1, 0],
                        [1, 0, 1, 0],
                        [0, 0, 0, 0],
                        [0, 1, 1, 0],
                    ],
                    "start": [0, 0],
                    "end": [3, 3],
                },
                "algorithm": "bfs",
            }
        }
    )

    maze: MazeSpec
    algorithm: AlgorithmName


class SolveResponse(BaseModel):
    """Uniform result contract returned by every algorithm.

    Definitions used for fair comparison:

    - ``visited``: nodes discovered (added to the visited set) in discovery order,
      including start and, when found, end.
    - ``explored_nodes``: nodes removed from the frontier and expanded, including
      the goal when it is expanded.
    - ``path``: ordered cells from start to end when found, otherwise ``[]``.
    - ``path_length``: number of edges in ``path`` (``len(path) - 1``);
      ``0`` when no path is found.
    - ``execution_time_ms``: wall-clock time of the algorithm call in
      milliseconds. For comparison runs, this is the mean over the runs.
    """

    algorithm: AlgorithmName
    found: bool
    path: list[tuple[int, int]]
    visited: list[tuple[int, int]]
    explored_nodes: int = Field(ge=0)
    path_length: int = Field(ge=0)
    execution_time_ms: float = Field(ge=0)


class CompareRequest(BaseModel):
    """Request body for comparing algorithms on the same maze."""

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "maze": {
                    "grid": [
                        [0, 0, 1, 0],
                        [1, 0, 1, 0],
                        [0, 0, 0, 0],
                        [0, 1, 1, 0],
                    ],
                    "start": [0, 0],
                    "end": [3, 3],
                },
                "algorithms": ["bfs", "dfs", "dijkstra", "astar"],
                "runs": 3,
            }
        }
    )

    maze: MazeSpec
    algorithms: list[AlgorithmName] | None = Field(
        default=None,
        description=(
            "Algorithms to compare. Omit to compare all four in the order "
            "bfs, dfs, dijkstra, astar."
        ),
    )
    runs: int = Field(
        default=1,
        ge=1,
        le=10,
        description="Timed runs per algorithm; reported execution_time_ms is the mean.",
    )

    @field_validator("algorithms")
    @classmethod
    def validate_algorithms(
        cls, algorithms: list[AlgorithmName] | None
    ) -> list[AlgorithmName] | None:
        if algorithms is None:
            return None
        if len(algorithms) == 0:
            raise ValueError("algorithms must contain at least one algorithm")
        if len(set(algorithms)) != len(algorithms):
            raise ValueError("algorithms must not contain duplicates")
        return algorithms

    @property
    def selected_algorithms(self) -> list[AlgorithmName]:
        """Algorithms to run, in request order."""
        if self.algorithms is not None:
            return list(self.algorithms)
        return list(AlgorithmName)


class CompareResponse(BaseModel):
    """Response for an algorithm comparison run."""

    runs: int = Field(ge=1, description="Number of timed runs per algorithm.")
    results: list[SolveResponse]
    fastest_algorithm: AlgorithmName | None = Field(
        default=None,
        description="Algorithm with the lowest mean execution time; ties go to request order.",
    )


# ---------------------------------------------------------------------------
# Algorithm catalog (theoretical metadata only; no measured values)
# ---------------------------------------------------------------------------

ALGORITHM_CATALOG: tuple[AlgorithmInfo, ...] = (
    AlgorithmInfo(
        id=AlgorithmName.BFS,
        name="Breadth-First Search",
        description=(
            "Explores cells in increasing order of edge distance with a FIFO queue. "
            "Complete and optimal on unweighted grids."
        ),
        data_structure="Queue (collections.deque)",
        time_complexity="O(V + E)",
        space_complexity="O(V)",
        guarantees_shortest_path=True,
    ),
    AlgorithmInfo(
        id=AlgorithmName.DFS,
        name="Depth-First Search",
        description=(
            "Explores as far as possible along each branch before backtracking with a "
            "LIFO stack. Not guaranteed to find a shortest path."
        ),
        data_structure="Stack (list)",
        time_complexity="O(V + E)",
        space_complexity="O(V)",
        guarantees_shortest_path=False,
    ),
    AlgorithmInfo(
        id=AlgorithmName.DIJKSTRA,
        name="Dijkstra's Algorithm",
        description=(
            "Expands the frontier in order of cumulative path cost using a min-priority "
            "queue. Optimal for non-negative edge weights."
        ),
        data_structure="Min-priority queue (heapq)",
        time_complexity="O((V + E) log V)",
        space_complexity="O(V)",
        guarantees_shortest_path=True,
    ),
    AlgorithmInfo(
        id=AlgorithmName.ASTAR,
        name="A* Search",
        description=(
            "Best-first search guided by f(n) = g(n) + h(n), where h is the Manhattan "
            "distance to the goal. Optimal with an admissible heuristic on this grid."
        ),
        data_structure="Min-priority queue (heapq) + Manhattan heuristic",
        time_complexity="O(E log V) worst case",
        space_complexity="O(V)",
        guarantees_shortest_path=True,
    ),
)
