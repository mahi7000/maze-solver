"""Pydantic models for maze payloads.

Cell values:
    0 = walkable
    1 = wall

Coordinates are ``[row, column]`` pairs (zero-based).
"""

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictInt,
    field_validator,
    model_validator,
)

# StrictInt prevents "0"/0.0/true style coercion: JSON cells must be integers.
Coordinate = tuple[StrictInt, StrictInt]

WALKABLE = 0
WALL = 1


class MazeSpec(BaseModel):
    """A rectangular maze with a start and an end position.

    The model is strict about its invariants so every endpoint that accepts a
    ``MazeSpec`` can rely on receiving a well-formed, walkable-endpoint maze.
    """

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "grid": [
                    [0, 0, 1, 0],
                    [1, 0, 1, 0],
                    [0, 0, 0, 0],
                    [0, 1, 1, 0],
                ],
                "start": [0, 0],
                "end": [3, 3],
            }
        }
    )

    grid: list[list[StrictInt]] = Field(
        description="2-D grid of cells: 0 = walkable, 1 = wall."
    )
    start: Coordinate = Field(description="Start cell as [row, column].")
    end: Coordinate = Field(description="End cell as [row, column].")

    @field_validator("grid")
    @classmethod
    def validate_grid(cls, grid: list[list[int]]) -> list[list[int]]:
        if not grid:
            raise ValueError("grid must contain at least one row")
        if any(len(row) == 0 for row in grid):
            raise ValueError("grid rows must not be empty")
        width = len(grid[0])
        if any(len(row) != width for row in grid):
            raise ValueError("grid must be rectangular: all rows must have the same length")
        for r, row in enumerate(grid):
            for c, cell in enumerate(row):
                if cell not in (WALKABLE, WALL):
                    raise ValueError(
                        f"grid[{r}][{c}] must be 0 (walkable) or 1 (wall), got {cell}"
                    )
        return grid

    @model_validator(mode="after")
    def validate_endpoints(self) -> "MazeSpec":
        rows = len(self.grid)
        cols = len(self.grid[0])

        for name, (row, col) in (("start", self.start), ("end", self.end)):
            if not (0 <= row < rows and 0 <= col < cols):
                raise ValueError(
                    f"{name} coordinate [{row}, {col}] is outside the {rows}x{cols} grid"
                )
            if self.grid[row][col] != WALKABLE:
                raise ValueError(
                    f"{name} coordinate [{row}, {col}] must be on a walkable cell (0)"
                )

        if self.start == self.end:
            raise ValueError("start and end must be different cells")

        return self

    @property
    def rows(self) -> int:
        return len(self.grid)

    @property
    def cols(self) -> int:
        return len(self.grid[0])


class MazeGenerateRequest(BaseModel):
    """Parameters for random perfect-maze generation.

    Rows and columns must be odd and between 5 and 101 inclusive so the
    randomized depth-first carver can always produce a connected perfect maze.
    """

    model_config = ConfigDict(
        json_schema_extra={"example": {"rows": 15, "cols": 15, "seed": 42}}
    )

    rows: int = Field(default=15, ge=5, le=101, description="Number of rows (odd).")
    cols: int = Field(default=15, ge=5, le=101, description="Number of columns (odd).")
    seed: int | None = Field(
        default=None,
        ge=0,
        le=2**32 - 1,
        description="Optional seed for reproducible generation.",
    )

    @model_validator(mode="after")
    def validate_odd_dimensions(self) -> "MazeGenerateRequest":
        if self.rows % 2 == 0 or self.cols % 2 == 0:
            raise ValueError(
                "rows and cols must both be odd so the generator can produce a perfect maze"
            )
        return self


class MazeValidationResponse(BaseModel):
    """Result of validating an otherwise well-formed maze payload."""

    valid: bool = True
    rows: int = Field(ge=1)
    cols: int = Field(ge=1)
    walkable_cells: int = Field(ge=0)
    wall_cells: int = Field(ge=0)
