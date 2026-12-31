import axios from 'axios';

import type {
  AlgorithmsResponse,
  ApiErrorPayload,
  CompareRequest,
  CompareResponse,
  HealthResponse,
  Maze,
  MazeGenerateRequest,
  MazeValidationResponse,
  SolveRequest,
  SolveResponse,
} from '../types/api';
import {
  mockComparePerformance,
  mockGenerateMaze,
  mockGetAlgorithms,
  mockGetHealth,
  mockSolveMaze,
  mockValidateMaze,
} from './mockApi';

/**
 * Single entry point for all backend communication.
 *
 * Components and hooks import functions from this module only; they never
 * talk to Axios or the mock module directly. Switching between mock and live
 * mode is controlled by environment variables:
 *
 *   VITE_API_BASE_URL   base URL including /api/v1 (default: localhost:8000)
 *   VITE_USE_MOCK_API  "false" to call the real backend; anything else = mock
 */

const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

export const isMockMode = import.meta.env.VITE_USE_MOCK_API !== 'false';

/** Error thrown by every API function with a user-presentable message. */
export class ApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown[];

  constructor(
    message: string,
    options: { status?: number; code?: string; details?: unknown[] } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }
}

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as ApiErrorPayload | undefined;
    const apiError = payload?.error;
    if (apiError?.message) {
      return new ApiError(apiError.message, {
        status: error.response?.status,
        code: apiError.code,
        details: apiError.details,
      });
    }
    if (error.response) {
      return new ApiError(
        `Request failed with status ${error.response.status}.`,
        { status: error.response.status },
      );
    }
    if (error.code === 'ECONNABORTED') {
      return new ApiError(
        'The request to the Maze Solver API timed out. Is the backend running?',
      );
    }
    return new ApiError(
      'Unable to reach the Maze Solver API. Is the backend running?',
    );
  }
  if (error instanceof Error) {
    return new ApiError(error.message);
  }
  return new ApiError('An unexpected error occurred.');
}

async function apiRequest<T>(
  url: string,
  config?: { method?: 'GET' | 'POST'; data?: unknown },
): Promise<T> {
  try {
    const response = await http.request<T>({
      url,
      method: config?.method ?? 'GET',
      data: config?.data,
    });
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
}

/** Extract a human-readable message from any thrown value. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

// ---------------------------------------------------------------------------
// API functions (contract: docs/api-contract.md)
// ---------------------------------------------------------------------------

export function getHealth(): Promise<HealthResponse> {
  if (isMockMode) {
    return mockGetHealth();
  }
  return apiRequest<HealthResponse>('/health');
}

export function getAlgorithms(): Promise<AlgorithmsResponse> {
  if (isMockMode) {
    return mockGetAlgorithms();
  }
  return apiRequest<AlgorithmsResponse>('/algorithms');
}

export function generateMaze(request: MazeGenerateRequest): Promise<Maze> {
  if (isMockMode) {
    return mockGenerateMaze(request);
  }
  return apiRequest<Maze>('/maze/generate', { method: 'POST', data: request });
}

export function validateMaze(maze: Maze): Promise<MazeValidationResponse> {
  if (isMockMode) {
    return mockValidateMaze(maze);
  }
  return apiRequest<MazeValidationResponse>('/maze/validate', {
    method: 'POST',
    data: maze,
  });
}

export function solveMaze(request: SolveRequest): Promise<SolveResponse> {
  if (isMockMode) {
    return mockSolveMaze(request);
  }
  return apiRequest<SolveResponse>('/algorithms/solve', {
    method: 'POST',
    data: request,
  });
}

export function comparePerformance(
  request: CompareRequest,
): Promise<CompareResponse> {
  if (isMockMode) {
    return mockComparePerformance(request);
  }
  return apiRequest<CompareResponse>('/performance/compare', {
    method: 'POST',
    data: request,
  });
}
