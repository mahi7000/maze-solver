"""Schemas shared across API endpoints."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    """Machine-readable error information."""

    code: str = Field(description="Stable error code, e.g. validation_error.")
    message: str = Field(description="Human-readable error message.")
    details: list[dict[str, Any]] | None = Field(
        default=None,
        description="Optional structured details, such as individual validation issues.",
    )


class ErrorResponse(BaseModel):
    """Error envelope returned by every non-2xx response."""

    error: ErrorDetail


class HealthResponse(BaseModel):
    """Response for the health check endpoint."""

    status: Literal["ok"] = "ok"
    service: str
    version: str
