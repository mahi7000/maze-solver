import { useCallback, useEffect, useRef, useState } from 'react';

import {
  generateMaze,
  getErrorMessage,
  solveMaze,
} from '../services/api';
import type {
  AlgorithmName,
  Maze,
  SolveResponse,
} from '../types/api';
import { sameCoordinate } from '../utils/maze';

export const DEFAULT_MAZE_ROWS = 11;
export const DEFAULT_MAZE_COLS = 11;

export interface MazeSolverState {
  maze: Maze | null;
  algorithm: AlgorithmName;
  result: SolveResponse | null;
  isGenerating: boolean;
  isSolving: boolean;
  isBusy: boolean;
  error: string | null;
  setAlgorithm: (algorithm: AlgorithmName) => void;
  generate: () => Promise<void>;
  solve: () => Promise<void>;
  reset: () => void;
  toggleWall: (row: number, col: number) => void;
}

/**
 * Owns the solver page state and talks to the backend only through
 * services/api.ts. Visualisation components stay presentation-only.
 */
export function useMazeSolver(): MazeSolverState {
  const [maze, setMaze] = useState<Maze | null>(null);
  const [algorithm, setAlgorithm] = useState<AlgorithmName>('bfs');
  const [result, setResult] = useState<SolveResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Incremented whenever a new operation starts or state is reset, so late
  // responses from stale requests are ignored.
  const operationId = useRef(0);

  const generate = useCallback(async () => {
    const current = ++operationId.current;
    setIsGenerating(true);
    setError(null);
    setResult(null);
    try {
      const nextMaze = await generateMaze({
        rows: DEFAULT_MAZE_ROWS,
        cols: DEFAULT_MAZE_COLS,
      });
      if (current !== operationId.current) {
        return;
      }
      setMaze(nextMaze);
    } catch (caught) {
      if (current !== operationId.current) {
        return;
      }
      setError(getErrorMessage(caught));
    } finally {
      if (current === operationId.current) {
        setIsGenerating(false);
      }
    }
  }, []);

  useEffect(() => {
    void generate();
  }, [generate]);

  const solve = useCallback(async () => {
    if (!maze || isSolving || isGenerating) {
      return;
    }
    const current = ++operationId.current;
    setIsSolving(true);
    setError(null);
    try {
      const response = await solveMaze({ maze, algorithm });
      if (current !== operationId.current) {
        return;
      }
      setResult(response);
    } catch (caught) {
      if (current !== operationId.current) {
        return;
      }
      setResult(null);
      setError(getErrorMessage(caught));
    } finally {
      if (current === operationId.current) {
        setIsSolving(false);
      }
    }
  }, [algorithm, isGenerating, isSolving, maze]);

  const reset = useCallback(() => {
    operationId.current += 1;
    setIsSolving(false);
    setResult(null);
    setError(null);
  }, []);

  const toggleWall = useCallback((row: number, col: number) => {
    setMaze((previous) => {
      if (!previous) {
        return previous;
      }
      const cell: [number, number] = [row, col];
      if (
        sameCoordinate(previous.start, cell) ||
        sameCoordinate(previous.end, cell)
      ) {
        return previous;
      }
      return {
        ...previous,
        grid: previous.grid.map((gridRow, rowIndex) =>
          rowIndex === row
            ? gridRow.map((value, colIndex) =>
                colIndex === col ? (value === 1 ? 0 : 1) : value,
              )
            : gridRow,
        ),
      };
    });
    setResult(null);
    setError(null);
  }, []);

  return {
    maze,
    algorithm,
    result,
    isGenerating,
    isSolving,
    isBusy: isGenerating || isSolving,
    error,
    setAlgorithm,
    generate,
    solve,
    reset,
    toggleWall,
  };
}
