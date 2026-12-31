import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const mockRequest = vi.hoisted(() => vi.fn());
const mockCreate = vi.hoisted(() => vi.fn(() => ({ request: mockRequest })));
const mockIsAxiosError = vi.hoisted(() =>
  vi.fn((error: unknown): boolean =>
    Boolean(error && typeof error === 'object' && 'isAxiosError' in error),
  ),
);

vi.mock('axios', () => ({
  default: {
    create: mockCreate,
    isAxiosError: mockIsAxiosError,
  },
}));

import { MOCK_MAZE, MOCK_SOLVE_RESULTS } from './mockData';

type ApiModule = typeof import('./api');
let api: ApiModule;

describe('API service in live mode', () => {
  beforeAll(async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'false');
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8000/api/v1///');
    vi.resetModules();
    api = await import('./api');
  });

  beforeEach(() => {
    mockRequest.mockReset();
    mockIsAxiosError.mockClear();
  });

  it('switches to live mode and trims trailing slashes from the base URL', () => {
    expect(api.isMockMode).toBe(false);
    expect(api.API_BASE_URL).toBe('http://localhost:8000/api/v1');
  });

  it('sends requests matching the documented API contract', async () => {
    mockRequest.mockResolvedValueOnce({
      data: { status: 'ok', service: 'Maze Solver API', version: '0.1.0' },
    });
    await expect(api.getHealth()).resolves.toMatchObject({ status: 'ok' });
    expect(mockRequest).toHaveBeenLastCalledWith({
      url: '/health',
      method: 'GET',
      data: undefined,
    });

    mockRequest.mockResolvedValueOnce({ data: { algorithms: [] } });
    await api.getAlgorithms();
    expect(mockRequest).toHaveBeenLastCalledWith({
      url: '/algorithms',
      method: 'GET',
      data: undefined,
    });

    mockRequest.mockResolvedValueOnce({ data: MOCK_MAZE });
    await api.generateMaze({ rows: 11, cols: 11, seed: 42 });
    expect(mockRequest).toHaveBeenLastCalledWith({
      url: '/maze/generate',
      method: 'POST',
      data: { rows: 11, cols: 11, seed: 42 },
    });

    mockRequest.mockResolvedValueOnce({
      data: { valid: true, rows: 11, cols: 11, walkable_cells: 80, wall_cells: 41 },
    });
    await api.validateMaze(MOCK_MAZE);
    expect(mockRequest).toHaveBeenLastCalledWith({
      url: '/maze/validate',
      method: 'POST',
      data: MOCK_MAZE,
    });

    mockRequest.mockResolvedValueOnce({ data: MOCK_SOLVE_RESULTS.bfs });
    await api.solveMaze({ maze: MOCK_MAZE, algorithm: 'bfs' });
    expect(mockRequest).toHaveBeenLastCalledWith({
      url: '/algorithms/solve',
      method: 'POST',
      data: { maze: MOCK_MAZE, algorithm: 'bfs' },
    });

    mockRequest.mockResolvedValueOnce({
      data: { runs: 3, results: [MOCK_SOLVE_RESULTS.astar], fastest_algorithm: 'astar' },
    });
    await api.comparePerformance({ maze: MOCK_MAZE, algorithms: ['astar'], runs: 3 });
    expect(mockRequest).toHaveBeenLastCalledWith({
      url: '/performance/compare',
      method: 'POST',
      data: { maze: MOCK_MAZE, algorithms: ['astar'], runs: 3 },
    });
  });

  it('maps a 422 validation_error envelope to ApiError with details', async () => {
    const details = [
      {
        field: 'maze',
        message: 'end coordinate must be walkable',
        type: 'value_error',
      },
    ];
    mockRequest.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 422,
        data: {
          error: {
            code: 'validation_error',
            message: 'Request validation failed.',
            details,
          },
        },
      },
    });

    await expect(
      api.solveMaze({ maze: MOCK_MAZE, algorithm: 'bfs' }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      code: 'validation_error',
      message: 'Request validation failed.',
      details,
    });
  });

  it('maps a 501 not_implemented envelope to ApiError', async () => {
    mockRequest.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 501,
        data: {
          error: {
            code: 'not_implemented',
            message: 'BFS is not implemented yet.',
          },
        },
      },
    });

    await expect(
      api.solveMaze({ maze: MOCK_MAZE, algorithm: 'bfs' }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 501,
      code: 'not_implemented',
      message: 'BFS is not implemented yet.',
    });
  });

  it('falls back to HTTP status when an error response has no envelope', async () => {
    mockRequest.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 500, data: 'Internal error' },
    });

    await expect(api.getHealth()).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      message: 'Request failed with status 500.',
    });
  });

  it('maps timeout errors to a readable timeout message', async () => {
    mockRequest.mockRejectedValueOnce({
      isAxiosError: true,
      code: 'ECONNABORTED',
    });

    await expect(api.getHealth()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'The request to the Maze Solver API timed out. Is the backend running?',
    });
  });

  it('maps network errors without a response to an unreachable message', async () => {
    mockRequest.mockRejectedValueOnce({
      isAxiosError: true,
      code: 'ERR_NETWORK',
    });

    await expect(api.getHealth()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Unable to reach the Maze Solver API. Is the backend running?',
    });
  });

  it('normalizes non-Axios Error and unknown thrown values', async () => {
    mockRequest.mockRejectedValueOnce(new Error('Boom'));
    await expect(api.getHealth()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Boom',
    });

    mockRequest.mockRejectedValueOnce('bad');
    await expect(api.getHealth()).rejects.toBeInstanceOf(api.ApiError);
  });
});
