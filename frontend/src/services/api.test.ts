import { describe, expect, it } from 'vitest';

import { ALGORITHM_IDS } from '../utils/algorithms';
import {
  API_BASE_URL,
  comparePerformance,
  generateMaze,
  getAlgorithms,
  getHealth,
  isMockMode,
  solveMaze,
  validateMaze,
} from './api';
import { MOCK_MAZE } from './mockData';

const SOLVE_RESPONSE_KEYS = [
  'algorithm',
  'execution_time_ms',
  'explored_nodes',
  'found',
  'path',
  'path_length',
  'visited',
].sort();

describe('API service in mock mode', () => {
  it('defaults to mock mode and a versioned base URL', () => {
    expect(isMockMode).toBe(true);
    expect(API_BASE_URL.endsWith('/api/v1')).toBe(true);
  });

  it('returns a mock health response', async () => {
    const health = await getHealth();

    expect(health.status).toBe('ok');
    expect(health.service).toMatch(/mock/i);
  });

  it('lists the four supported algorithms in catalog order', async () => {
    const { algorithms } = await getAlgorithms();

    expect(algorithms.map((algorithm) => algorithm.id)).toEqual(ALGORITHM_IDS);
    for (const algorithm of algorithms) {
      expect(algorithm.time_complexity).toMatch(/^O\(/);
      expect(algorithm.space_complexity).toMatch(/^O\(/);
    }
  });

  it('generates a valid sample maze', async () => {
    const maze = await generateMaze({ rows: 11, cols: 11 });

    expect(maze.grid).toHaveLength(11);
    expect(maze.grid.every((row) => row.length === 11)).toBe(true);
    expect(maze.grid[maze.start[0]][maze.start[1]]).toBe(0);
    expect(maze.grid[maze.end[0]][maze.end[1]]).toBe(0);
  });

  it('returns a fresh copy of the maze so callers cannot mutate fixtures', async () => {
    const first = await generateMaze({ rows: 11, cols: 11 });
    first.grid[0][0] = 1;

    const second = await generateMaze({ rows: 11, cols: 11 });
    expect(second.grid[0][0]).toBe(0);
  });

  it('validates a maze and reports cell counts', async () => {
    const stats = await validateMaze(MOCK_MAZE);

    expect(stats.valid).toBe(true);
    expect(stats.rows).toBe(11);
    expect(stats.cols).toBe(11);
    expect(stats.walkable_cells + stats.wall_cells).toBe(121);
  });

  it('rejects a maze whose destination is a wall', async () => {
    await expect(
      validateMaze({ ...MOCK_MAZE, end: [0, 5] }),
    ).rejects.toThrow(/walkable/i);
  });

  it.each(ALGORITHM_IDS)(
    'returns a contract-shaped solve response for %s',
    async (algorithm) => {
      const result = await solveMaze({ maze: MOCK_MAZE, algorithm });

      expect(Object.keys(result).sort()).toEqual(SOLVE_RESPONSE_KEYS);
      expect(result.algorithm).toBe(algorithm);
      expect(result.found).toBe(true);
      expect(result.path[0]).toEqual(MOCK_MAZE.start);
      expect(result.path[result.path.length - 1]).toEqual(MOCK_MAZE.end);
      expect(result.path_length).toBe(result.path.length - 1);
      expect(result.explored_nodes).toBeGreaterThan(0);
      expect(result.visited.length).toBeGreaterThanOrEqual(result.explored_nodes);
      expect(result.execution_time_ms).toBeGreaterThanOrEqual(0);
    },
  );

  it('compares all algorithms by default', async () => {
    const comparison = await comparePerformance({ maze: MOCK_MAZE });

    expect(comparison.runs).toBe(1);
    expect(comparison.results.map((result) => result.algorithm)).toEqual(
      ALGORITHM_IDS,
    );
    expect(comparison.fastest_algorithm).not.toBeNull();
    expect(comparison.results.map((result) => result.algorithm)).toContain(
      comparison.fastest_algorithm,
    );
  });

  it('honours a requested algorithm subset and run count', async () => {
    const comparison = await comparePerformance({
      maze: MOCK_MAZE,
      algorithms: ['astar', 'bfs'],
      runs: 3,
    });

    expect(comparison.runs).toBe(3);
    expect(comparison.results.map((result) => result.algorithm)).toEqual([
      'astar',
      'bfs',
    ]);
    expect(comparison.fastest_algorithm).toBe('bfs');
  });
});
