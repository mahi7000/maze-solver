"""Shared pytest fixtures."""

from copy import deepcopy
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.main import app

VALID_MAZE = {
    "grid": [
        [0, 0, 1, 0],
        [1, 0, 1, 0],
        [0, 0, 0, 0],
        [0, 1, 1, 0],
    ],
    "start": [0, 0],
    "end": [3, 3],
}


@pytest.fixture
def client() -> Iterator[TestClient]:
    """A TestClient bound to the application with lifespan handling."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def maze_payload() -> dict:
    """A fresh copy of the canonical valid maze payload."""
    return deepcopy(VALID_MAZE)
