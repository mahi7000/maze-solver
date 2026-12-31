"""Consistent JSON error envelope for every failure response.

Success responses are handled by FastAPI response models. Failures are
normalised to::

    {"error": {"code": "...", "message": "...", "details": [...]}}

``details`` is only present when there is something structured to report
(for example, per-field validation issues).
"""

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger(__name__)

_HTTP_ERROR_CODES = {
    400: "bad_request",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    422: "validation_error",
    500: "internal_error",
    501: "not_implemented",
}


def _error_response(
    status_code: int,
    code: str,
    message: str,
    details: list[dict[str, Any]] | None = None,
) -> JSONResponse:
    error: dict[str, Any] = {"code": code, "message": message}
    if details is not None:
        error["details"] = details
    return JSONResponse(status_code=status_code, content={"error": error})


def _format_validation_errors(exc: RequestValidationError) -> list[dict[str, Any]]:
    details: list[dict[str, Any]] = []
    for issue in exc.errors():
        location = [str(part) for part in issue.get("loc", [])]
        # Drop the leading request location ("body", "query", ...).
        if location and location[0] in {"body", "query", "path", "header", "cookie"}:
            location = location[1:]
        details.append(
            {
                "field": ".".join(location) if location else "body",
                "message": issue.get("msg", "Invalid value"),
                "type": issue.get("type", "value_error"),
            }
        )
    return details


def register_exception_handlers(app: FastAPI) -> None:
    """Attach exception handlers that emit the documented error envelope."""

    @app.exception_handler(RequestValidationError)
    async def handle_request_validation(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return _error_response(
            status_code=422,
            code="validation_error",
            message="Request validation failed.",
            details=_format_validation_errors(exc),
        )

    @app.exception_handler(NotImplementedError)
    async def handle_not_implemented(
        request: Request, exc: NotImplementedError
    ) -> JSONResponse:
        message = str(exc) or "This feature is not implemented yet."
        return _error_response(
            status_code=501, code="not_implemented", message=message
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(
        request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        detail = exc.detail
        if isinstance(detail, dict) and "message" in detail:
            code = str(detail.get("code", _HTTP_ERROR_CODES.get(exc.status_code, "http_error")))
            message = str(detail["message"])
            details = detail.get("details")
        else:
            code = _HTTP_ERROR_CODES.get(exc.status_code, "http_error")
            message = str(detail) if detail else "Request failed."
            details = None

        response = _error_response(exc.status_code, code, message, details)
        if exc.headers:
            for header, value in exc.headers.items():
                response.headers[header] = value
        return response

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error while processing %s %s", request.method, request.url.path)
        return _error_response(
            status_code=500,
            code="internal_error",
            message="An unexpected error occurred.",
        )
