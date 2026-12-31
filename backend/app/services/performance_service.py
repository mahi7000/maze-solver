"""Performance comparison service.

Status: initialization stub. Comparison needs all four pathfinding algorithms,
so it is implemented after they are available (Milestone 2/3).

Planned behaviour (see ``docs/api-contract.md``)
------------------------------------------------
1. Resolve the algorithms to compare (request order, or all four by default).
2. For each algorithm and each of ``runs`` timed runs, execute the pure
   algorithm function on the maze and measure wall-clock duration with
   ``time.perf_counter()``.
3. Report the mean execution time in milliseconds on the shared
   ``SolveResponse`` contract, along with the other result fields.
4. ``fastest_algorithm`` is the algorithm with the lowest mean time; ties are
   broken by request order.

No performance value is returned until it has actually been measured.
"""

from app.models.algorithm import CompareRequest, CompareResponse


def compare_algorithms(request: CompareRequest) -> CompareResponse:
    """Compare the selected algorithms on one maze.

    Args:
        request: Validated comparison request.

    Returns:
        A ``CompareResponse`` with one result per selected algorithm.

    Raises:
        NotImplementedError: Until the algorithms are implemented.
    """
    raise NotImplementedError(
        "Performance comparison is not implemented yet because the four "
        "pathfinding algorithms are not implemented. No performance values "
        "are reported until they can be measured."
    )
