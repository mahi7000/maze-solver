import type { Coordinate, Maze, SolveResponse } from '../types/api';

export function coordinateKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function sameCoordinate(a: Coordinate, b: Coordinate): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

export interface MazeOverlay {
  visited: Set<string>;
  path: Set<string>;
}

/**
 * Convert a solve result into lookup sets for grid rendering.
 * This is visualization-only: no pathfinding happens in the frontend.
 */
export function buildOverlay(result: SolveResponse | null): MazeOverlay {
  if (!result) {
    return { visited: new Set<string>(), path: new Set<string>() };
  }
  return {
    visited: new Set(result.visited.map(([row, col]) => coordinateKey(row, col))),
    path: new Set(result.path.map(([row, col]) => coordinateKey(row, col))),
  };
}

export function countWalkable(maze: Maze): number {
  return maze.grid.reduce(
    (total, row) => total + row.filter((cell) => cell === 0).length,
    0,
  );
}
