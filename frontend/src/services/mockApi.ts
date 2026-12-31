import type {
  AlgorithmName,
  AlgorithmsResponse,
  CompareRequest,
  CompareResponse,
  HealthResponse,
  Maze,
  MazeGenerateRequest,
  MazeValidationResponse,
  SolveRequest,
  SolveResponse,
} from '../types/api';
import { ALGORITHM_IDS } from '../utils/algorithms';
import {
  MOCK_ALGORITHM_CATALOG,
  MOCK_MAZE,
  MOCK_SOLVE_RESULTS,
} from './mockData';

/**
 * Mock implementation of the API contract.
 *
 * Used when VITE_USE_MOCK_API is not "false". It returns static sample data
 * with a small artificial delay so loading states behave like a real network
 * request. It does NOT perform pathfinding and never claims measured timings.
 */

const MOCK_DELAY_MS = 120;

function wait(ms: number = MOCK_DELAY_MS): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export async function mockGetHealth(): Promise<HealthResponse> {
  await wait(80);
  return {
    status: 'ok',
    service: 'Maze Solver Mock API',
    version: '0.1.0 (mock)',
  };
}

export async function mockGetAlgorithms(): Promise<AlgorithmsResponse> {
  await wait();
  return { algorithms: clone(MOCK_ALGORITHM_CATALOG) };
}

export async function mockGenerateMaze(
  _request: MazeGenerateRequest,
): Promise<Maze> {
  await wait();
  // The mock returns one fixed sample maze regardless of requested dimensions.
  return clone(MOCK_MAZE);
}

export async function mockValidateMaze(
  maze: Maze,
): Promise<MazeValidationResponse> {
  await wait();
  const rows = maze.grid.length;
  if (rows === 0) {
    throw new Error('grid must contain at least one row');
  }
  const cols = maze.grid[0].length;
  if (cols === 0) {
    throw new Error('grid rows must not be empty');
  }
  if (maze.grid.some((row) => row.length !== cols)) {
    throw new Error('grid must be rectangular');
  }
  if (maze.grid.some((row) => row.some((cell) => cell !== 0 && cell !== 1))) {
    throw new Error('grid cells must be 0 (walkable) or 1 (wall)');
  }

  const [startRow, startCol] = maze.start;
  const [endRow, endCol] = maze.end;
  for (const [name, row, col] of [
    ['start', startRow, startCol],
    ['end', endRow, endCol],
  ] as const) {
    if (row < 0 || row >= rows || col < 0 || col >= cols) {
      throw new Error(`${name} coordinate is outside the grid`);
    }
    if (maze.grid[row][col] !== 0) {
      throw new Error(`${name} must be on a walkable cell (0)`);
    }
  }
  if (startRow === endRow && startCol === endCol) {
    throw new Error('start and end must be different cells');
  }

  const walkable = maze.grid.reduce(
    (total, row) => total + row.filter((cell) => cell === 0).length,
    0,
  );
  return {
    valid: true,
    rows,
    cols,
    walkable_cells: walkable,
    wall_cells: rows * cols - walkable,
  };
}

export async function mockSolveMaze(
  request: SolveRequest,
): Promise<SolveResponse> {
  await wait();
  // Static fixture for the sample maze; no pathfinding is performed here.
  return clone(MOCK_SOLVE_RESULTS[request.algorithm]);
}

export async function mockComparePerformance(
  request: CompareRequest,
): Promise<CompareResponse> {
  await wait(180);
  const algorithms: AlgorithmName[] =
    request.algorithms && request.algorithms.length > 0
      ? request.algorithms
      : ALGORITHM_IDS;

  const results = algorithms.map((algorithm) =>
    clone(MOCK_SOLVE_RESULTS[algorithm]),
  );

  let fastest: AlgorithmName | null = null;
  let fastestTime = Number.POSITIVE_INFINITY;
  for (const result of results) {
    if (result.execution_time_ms < fastestTime) {
      fastestTime = result.execution_time_ms;
      fastest = result.algorithm;
    }
  }

  return {
    runs: request.runs ?? 1,
    results,
    fastest_algorithm: fastest,
  };
}
