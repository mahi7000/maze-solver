"""Performance comparison service.

Implements the comparison semantics documented in ``docs/api-contract.md``:

1. Resolve the algorithms to compare (request order, or all four by default).
2. For each algorithm and each of ``runs`` timed runs, execute the pure
   algorithm function on a fresh copy of the maze grid and measure wall-clock
   duration with ``time.perf_counter()``.
3. Report the mean execution time in milliseconds on the shared
   ``SolveResponse`` contract, along with the other result fields.
4. ``fastest_algorithm`` is the algorithm with the lowest mean time; ties are
   broken by request order.

Timing covers only the algorithm call itself; copying the grid happens before
the timer starts and response construction happens after it stops. Every
value is measured from real runs — nothing is cached or hard-coded.
"""

from time import perf_counter

from app.algorithms import ALGORITHM_REGISTRY
from app.algorithms.base import AlgorithmResult
from app.models.algorithm import CompareRequest, CompareResponse, SolveResponse


def compare_algorithms(request: CompareRequest) -> CompareResponse:
    """Compare the selected algorithms on one maze.

    Args:
        request: Validated comparison request.

    Returns:
        A ``CompareResponse`` with one result per selected algorithm, in
        request order.
    """
    results: list[SolveResponse] = []

    for algorithm in request.selected_algorithms:
        runner = ALGORITHM_REGISTRY[algorithm.value]
        total_seconds = 0.0
        result: AlgorithmResult | None = None

        for _ in range(request.runs):
            # Algorithms are pure, but hand each run its own copy so a buggy
            # implementation could never contaminate later runs or the request.
            grid_copy = [row[:] for row in request.maze.grid]

            started_at = perf_counter()
            result = runner(grid_copy, request.maze.start, request.maze.end)
            total_seconds += perf_counter() - started_at

        if result is None:  # pragma: no cover - validated runs >= 1 guarantees this
            raise RuntimeError("Comparison completed without running an algorithm")

        results.append(
            SolveResponse(
                algorithm=algorithm,
                found=result.found,
                path=result.path,
                visited=result.visited,
                explored_nodes=result.explored_nodes,
                path_length=result.path_length,
                execution_time_ms=(total_seconds / request.runs) * 1000.0,
            )
        )

    fastest_algorithm = (
        min(results, key=lambda item: item.execution_time_ms).algorithm
        if results
        else None
    )

    return CompareResponse(
        runs=request.runs,
        results=results,
        fastest_algorithm=fastest_algorithm,
    )
