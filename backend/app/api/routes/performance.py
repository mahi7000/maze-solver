"""Performance comparison endpoint."""

from fastapi import APIRouter

from app.models.algorithm import CompareRequest, CompareResponse
from app.models.common import ErrorResponse
from app.services import performance_service

router = APIRouter()


@router.post(
    "/compare",
    response_model=CompareResponse,
    summary="Compare algorithm performance on a maze",
    responses={
        422: {
            "model": ErrorResponse,
            "description": "The maze or comparison options are invalid.",
        },
        501: {
            "model": ErrorResponse,
            "description": "Comparison is not implemented until the algorithms exist.",
        },
    },
)
def compare_performance(request: CompareRequest) -> CompareResponse:
    return performance_service.compare_algorithms(request)
