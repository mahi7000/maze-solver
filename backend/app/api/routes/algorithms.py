"""Algorithm catalog and maze-solving endpoints."""

import time

from fastapi import APIRouter

from app.algorithms import ALGORITHM_REGISTRY
from app.models.algorithm import (
    ALGORITHM_CATALOG,
    AlgorithmsResponse,
    SolveRequest,
    SolveResponse,
)
from app.models.common import ErrorResponse

router = APIRouter()


@router.get(
    "",
    response_model=AlgorithmsResponse,
    summary="List the supported pathfinding algorithms",
)
def list_algorithms() -> AlgorithmsResponse:
    return AlgorithmsResponse(algorithms=list(ALGORITHM_CATALOG))


@router.post(
    "/solve",
    response_model=SolveResponse,
    summary="Solve a maze with one algorithm",
    responses={
        422: {
            "model": ErrorResponse,
            "description": "The maze or algorithm is invalid.",
        },
        501: {
            "model": ErrorResponse,
            "description": "The selected algorithm is not implemented yet.",
        },
    },
)
def solve_maze(request: SolveRequest) -> SolveResponse:
    """Run the selected algorithm and wrap its result in the shared contract.

    Only the algorithm call itself is timed: validation, request parsing and
    response serialisation are excluded from ``execution_time_ms``.
    """
    runner = ALGORITHM_REGISTRY[request.algorithm.value]

    started_at = time.perf_counter()
    result = runner(request.maze.grid, request.maze.start, request.maze.end)
    elapsed_ms = (time.perf_counter() - started_at) * 1000.0

    return SolveResponse(
        algorithm=request.algorithm,
        found=result.found,
        path=result.path,
        visited=result.visited,
        explored_nodes=result.explored_nodes,
        path_length=result.path_length,
        execution_time_ms=elapsed_ms,
    )
