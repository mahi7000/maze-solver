"""Tests for the health endpoint, CORS, OpenAPI and error envelope."""

from fastapi.testclient import TestClient

EXPECTED_PATHS = {
    "/api/v1/health": {"get"},
    "/api/v1/algorithms": {"get"},
    "/api/v1/algorithms/solve": {"post"},
    "/api/v1/maze/generate": {"post"},
    "/api/v1/maze/validate": {"post"},
    "/api/v1/performance/compare": {"post"},
}


def test_health_returns_ok(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "Maze Solver API",
        "version": "0.1.0",
    }


def test_swagger_ui_is_served(client: TestClient) -> None:
    response = client.get("/docs")

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "swagger" in response.text.lower()


def test_openapi_registers_every_contract_route(client: TestClient) -> None:
    response = client.get("/openapi.json")

    assert response.status_code == 200
    schema = response.json()
    paths = schema["paths"]

    for path, methods in EXPECTED_PATHS.items():
        assert path in paths, f"Missing route {path}"
        for method in methods:
            assert method in paths[path], f"Missing {method.upper()} {path}"


def test_cors_preflight_allows_configured_frontend_origin(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_rejects_unknown_origin(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://evil.example",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers


def test_simple_cors_request_includes_allow_origin(client: TestClient) -> None:
    response = client.get(
        "/api/v1/health",
        headers={"Origin": "http://127.0.0.1:5173"},
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://127.0.0.1:5173"


def test_unknown_route_returns_error_envelope(client: TestClient) -> None:
    response = client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "not_found",
            "message": "Not Found",
        }
    }


def test_wrong_method_returns_error_envelope(client: TestClient) -> None:
    response = client.get("/api/v1/algorithms/solve")

    assert response.status_code == 405
    body = response.json()
    assert body["error"]["code"] == "method_not_allowed"
    assert body["error"]["message"] == "Method Not Allowed"
