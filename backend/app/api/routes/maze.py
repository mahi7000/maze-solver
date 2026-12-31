"""Maze generation and validation endpoints."""

from fastapi import APIRouter

from app.models.common import ErrorResponse
from app.models.maze import (
    MazeGenerateRequest,
    MazeSpec,
    MazeValidationResponse,
)
from app.services import maze_service

router = APIRouter()


@router.post(
    "/generate",
    response_model=MazeSpec,
    summary="Generate a random perfect maze",
    responses={
        422: {
            "model": ErrorResponse,
            "description": "Rows or columns are not valid odd dimensions (5..101).",
        }
    },
)
def generate_maze(request: MazeGenerateRequest) -> MazeSpec:
    return maze_service.generate_maze(request)


@router.post(
    "/validate",
    response_model=MazeValidationResponse,
    summary="Validate a maze payload and return cell statistics",
    responses={
        422: {
            "model": ErrorResponse,
            "description": "The maze payload violates the maze schema.",
        }
    },
)
def validate_maze(maze: MazeSpec) -> MazeValidationResponse:
    return maze_service.validate_maze(maze)
