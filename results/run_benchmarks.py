"""Reproducible Milestone 4 benchmark suite for Maze Solver.

Runs all four implemented algorithms (BFS, DFS, Dijkstra, A*) through the
exact same ``performance_service.compare_algorithms`` service used by
``POST /api/v1/performance/compare``.

Outputs (written next to this script under ``results/``):
  - ``benchmark_results.json``: full raw output + environment metadata
  - ``benchmark_results.csv``: flat table for spreadsheets / plotting

Usage (from repository root):
    python results/run_benchmarks.py
"""

from __future__ import annotations

import csv
import json
import os
import platform
import random
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT / "backend"
RESULTS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

from app.models.algorithm import AlgorithmName, CompareRequest  # noqa: E402
from app.models.maze import MazeGenerateRequest, MazeSpec  # noqa: E402
from app.services.maze_service import generate_maze  # noqa: E402
from app.services.performance_service import compare_algorithms  # noqa: E402

RUNS_PER_ALGORITHM = 10
SEED = 42


def _gen(rows: int, cols: int, seed: int) -> MazeSpec:
    return generate_maze(MazeGenerateRequest(rows=rows, cols=cols, seed=seed))


def _make_loopy_maze(rows: int, cols: int, seed: int, open_ratio: float = 0.35) -> MazeSpec:
    """Start from a generated perfect maze and remove a fixed share of interior walls."""
    base = _gen(rows=rows, cols=cols, seed=seed)
    grid = [row[:] for row in base.grid]
    rng = random.Random(seed + 1000)

    wall_candidates = [
        (r, c)
        for r in range(1, rows - 1)
        for c in range(1, cols - 1)
        if grid[r][c] == 1
    ]
    rng.shuffle(wall_candidates)
    to_open = int(len(wall_candidates) * open_ratio)
    for r, c in wall_candidates[:to_open]:
        grid[r][c] = 0

    return MazeSpec(grid=grid, start=base.start, end=base.end)


def _make_open_maze(rows: int, cols: int) -> MazeSpec:
    """Open grid with two interior barrier strips so paths can go around cleanly."""
    grid = [[0 for _ in range(cols)] for _ in range(rows)]
    for r in range(0, rows - 3):
        grid[r][cols // 3] = 1
    for r in range(3, rows):
        grid[r][(2 * cols) // 3] = 1
    return MazeSpec(grid=grid, start=(0, 0), end=(rows - 1, cols - 1))


def _make_narrow_snake_maze(rows: int, cols: int) -> MazeSpec:
    """Deterministic single-width winding corridor maze (odd dimensions)."""
    grid = [[1 for _ in range(cols)] for _ in range(rows)]
    for r in range(0, rows, 2):
        for c in range(cols):
            grid[r][c] = 0
        if r + 1 < rows:
            connector_col = cols - 1 if (r // 2) % 2 == 0 else 0
            grid[r + 1][connector_col] = 0
    return MazeSpec(grid=grid, start=(0, 0), end=(rows - 1, cols - 1))


def _make_unsolvable_maze(rows: int, cols: int, seed: int) -> MazeSpec:
    """Generated maze with the destination cell isolated by walls."""
    base = _gen(rows=rows, cols=cols, seed=seed)
    grid = [row[:] for row in base.grid]
    end_r, end_c = base.end
    for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        nr, nc = end_r + dr, end_c + dc
        if 0 <= nr < rows and 0 <= nc < cols:
            grid[nr][nc] = 1
    return MazeSpec(grid=grid, start=base.start, end=base.end)


def _git_commit() -> str:
    try:
        return (
            subprocess.check_output(
                ["git", "rev-parse", "--short", "HEAD"],
                cwd=str(ROOT),
                text=True,
                stderr=subprocess.DEVNULL,
            ).strip()
        )
    except Exception:
        return "unknown"


def _node_version() -> str:
    try:
        return (
            subprocess.check_output(
                ["node", "-v"],
                text=True,
                stderr=subprocess.DEVNULL,
            ).strip()
        )
    except Exception:
        return "unknown"


def build_suite() -> list[tuple[str, str, MazeSpec]]:
    """Return (case_id, description, maze) benchmark cases."""
    return [
        (
            "case1_perfect_11x11",
            "Small perfect maze (11x11, seed=42, unique path)",
            _gen(rows=11, cols=11, seed=SEED),
        ),
        (
            "perfect_21x21",
            "Medium perfect maze (21x21, seed=42, unique path)",
            _gen(rows=21, cols=21, seed=SEED),
        ),
        (
            "perfect_31x31",
            "Medium-large perfect maze (31x31, seed=42, unique path)",
            _gen(rows=31, cols=31, seed=SEED),
        ),
        (
            "case2_perfect_51x51",
            "Large perfect maze (51x51, seed=42, unique path)",
            _gen(rows=51, cols=51, seed=SEED),
        ),
        (
            "case3_loopy_21x21",
            "Loopy maze with multiple routes (21x21, seed=42, 35% interior walls opened)",
            _make_loopy_maze(rows=21, cols=21, seed=SEED, open_ratio=0.35),
        ),
        (
            "open_21x21",
            "Open grid with two interior barriers (21x21, tests heuristic guidance)",
            _make_open_maze(rows=21, cols=21),
        ),
        (
            "case4_narrow_15x15",
            "Narrow winding corridor maze (15x15, constrained passages)",
            _make_narrow_snake_maze(rows=15, cols=15),
        ),
        (
            "case5_unsolvable_11x11",
            "Unsolvable maze (11x11, seed=42, destination walled off)",
            _make_unsolvable_maze(rows=11, cols=11, seed=SEED),
        ),
    ]


def main() -> None:
    env_info = {
        "recorded_at_utc": datetime.now(timezone.utc).isoformat(),
        "os": platform.platform(),
        "cpu": platform.processor(),
        "cpu_cores": os.cpu_count(),
        "python_version": platform.python_version(),
        "node_version": _node_version(),
        "git_commit": _git_commit(),
        "runs_per_algorithm": RUNS_PER_ALGORITHM,
        "seed": SEED,
        "timing_method": "performance_service.compare_algorithms (time.perf_counter mean over runs, fresh grid copy per run)",
    }

    suite = build_suite()
    cases_output = []
    csv_rows = []

    for case_id, description, maze in suite:
        rows = len(maze.grid)
        cols = len(maze.grid[0])
        walkable = sum(cell == 0 for row in maze.grid for cell in row)
        walls = rows * cols - walkable

        request = CompareRequest(
            maze=maze,
            algorithms=[
                AlgorithmName.BFS,
                AlgorithmName.DFS,
                AlgorithmName.DIJKSTRA,
                AlgorithmName.ASTAR,
            ],
            runs=RUNS_PER_ALGORITHM,
        )
        comparison = compare_algorithms(request)

        case_entry = {
            "case_id": case_id,
            "description": description,
            "rows": rows,
            "cols": cols,
            "walkable_cells": walkable,
            "wall_cells": walls,
            "start": list(maze.start),
            "end": list(maze.end),
            "runs": comparison.runs,
            "fastest_algorithm": comparison.fastest_algorithm.value
            if comparison.fastest_algorithm
            else None,
            "results": [],
        }

        for result in comparison.results:
            visited_count = len(result.visited)
            item = {
                "algorithm": result.algorithm.value,
                "found": result.found,
                "path_length": result.path_length,
                "explored_nodes": result.explored_nodes,
                "visited_nodes": visited_count,
                "execution_time_ms": round(result.execution_time_ms, 6),
            }
            case_entry["results"].append(item)
            csv_rows.append(
                {
                    "case_id": case_id,
                    "rows": rows,
                    "cols": cols,
                    "walkable_cells": walkable,
                    "wall_cells": walls,
                    "algorithm": result.algorithm.value,
                    "found": result.found,
                    "path_length": result.path_length,
                    "explored_nodes": result.explored_nodes,
                    "visited_nodes": visited_count,
                    "execution_time_ms": f"{result.execution_time_ms:.6f}",
                    "runs": comparison.runs,
                    "is_fastest": (
                        comparison.fastest_algorithm == result.algorithm
                    ),
                }
            )

        cases_output.append(case_entry)

    json_path = RESULTS_DIR / "benchmark_results.json"
    csv_path = RESULTS_DIR / "benchmark_results.csv"

    json_path.write_text(
        json.dumps({"environment": env_info, "cases": cases_output}, indent=2),
        encoding="utf-8",
    )

    with csv_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=[
                "case_id",
                "rows",
                "cols",
                "walkable_cells",
                "wall_cells",
                "algorithm",
                "found",
                "path_length",
                "explored_nodes",
                "visited_nodes",
                "execution_time_ms",
                "runs",
                "is_fastest",
            ],
        )
        writer.writeheader()
        writer.writerows(csv_rows)

    print(f"Wrote {json_path}")
    print(f"Wrote {csv_path}")
    for case in cases_output:
        print(
            f"\n[{case['case_id']}] {case['rows']}x{case['cols']} "
            f"(walkable={case['walkable_cells']}, fastest={case['fastest_algorithm']})"
        )
        for r in case["results"]:
            print(
                f"  {r['algorithm']:8s} found={str(r['found']):5s} "
                f"len={r['path_length']:4d} explored={r['explored_nodes']:4d} "
                f"visited={r['visited_nodes']:4d} time_ms={r['execution_time_ms']:.4f}"
            )


if __name__ == "__main__":
    main()
