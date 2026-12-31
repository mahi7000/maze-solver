"""API v1 route aggregation.

Each route module owns one resource area and is mounted under the versioned
prefix by ``app.main``. The URL layout is documented in
``docs/api-contract.md``.
"""

from fastapi import APIRouter

from app.api.routes import algorithms, health, maze, performance

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(maze.router, prefix="/maze", tags=["maze"])
api_router.include_router(algorithms.router, prefix="/algorithms", tags=["algorithms"])
api_router.include_router(performance.router, prefix="/performance", tags=["performance"])

__all__ = ["api_router"]
