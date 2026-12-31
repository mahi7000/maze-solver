import { useCallback, useState } from 'react';

import {
  comparePerformance,
  generateMaze,
  getErrorMessage,
} from '../services/api';
import type { CompareResponse } from '../types/api';
import { ALGORITHM_IDS } from '../utils/algorithms';
import { DEFAULT_MAZE_COLS, DEFAULT_MAZE_ROWS } from './useMazeSolver';

export interface ComparisonState {
  response: CompareResponse | null;
  isLoading: boolean;
  error: string | null;
  run: () => Promise<void>;
}

/**
 * Generates a fresh maze and asks the backend (or mock) to compare all four
 * algorithms on it. Timings shown in the UI always come from this response.
 */
export function useComparison(): ComparisonState {
  const [response, setResponse] = useState<CompareResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const maze = await generateMaze({
        rows: DEFAULT_MAZE_ROWS,
        cols: DEFAULT_MAZE_COLS,
      });
      const comparison = await comparePerformance({
        maze,
        algorithms: ALGORITHM_IDS,
        runs: 1,
      });
      setResponse(comparison);
    } catch (caught) {
      setResponse(null);
      setError(getErrorMessage(caught));
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { response, isLoading, error, run };
}
