/**
 * TypeScript mirror of the API contract in docs/api-contract.md.
 * Keep these types aligned with backend/app/models/*.py.
 */

export type AlgorithmName = 'bfs' | 'dfs' | 'dijkstra' | 'astar';

/** [row, column], zero-based. */
export type Coordinate = [number, number];

export interface Maze {
  /** 0 = walkable, 1 = wall. */
  grid: number[][];
  start: Coordinate;
  end: Coordinate;
}

export interface MazeGenerateRequest {
  rows: number;
  cols: number;
  seed?: number;
}

export interface MazeValidationResponse {
  valid: boolean;
  rows: number;
  cols: number;
  walkable_cells: number;
  wall_cells: number;
}

export interface AlgorithmInfo {
  id: AlgorithmName;
  name: string;
  description: string;
  data_structure: string;
  time_complexity: string;
  space_complexity: string;
  guarantees_shortest_path: boolean;
}

export interface AlgorithmsResponse {
  algorithms: AlgorithmInfo[];
}

export interface SolveRequest {
  maze: Maze;
  algorithm: AlgorithmName;
}

export interface SolveResponse {
  algorithm: AlgorithmName;
  found: boolean;
  path: Coordinate[];
  visited: Coordinate[];
  explored_nodes: number;
  path_length: number;
  execution_time_ms: number;
}

export interface CompareRequest {
  maze: Maze;
  algorithms?: AlgorithmName[];
  runs?: number;
}

export interface CompareResponse {
  runs: number;
  results: SolveResponse[];
  fastest_algorithm: AlgorithmName | null;
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
}

export interface ValidationIssue {
  field: string;
  message: string;
  type: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: ValidationIssue[] | unknown[];
  };
}
