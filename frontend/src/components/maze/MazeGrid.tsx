import { useMemo } from 'react';

import type { Maze, SolveResponse } from '../../types/api';
import { buildOverlay, coordinateKey, sameCoordinate } from '../../utils/maze';

interface MazeGridProps {
  maze: Maze;
  result?: SolveResponse | null;
  /** When provided, walkable/wall cells (except start and end) are clickable. */
  onCellClick?: (row: number, col: number) => void;
  /** Disable cell interaction while a request is running. */
  disabled?: boolean;
}

/**
 * Pure presentation component for the maze. It draws walls, start/destination,
 * visited cells and the final path from a SolveResponse. It never computes a
 * path itself; it only maps backend coordinates onto cells.
 */
export function MazeGrid({
  maze,
  result = null,
  onCellClick,
  disabled = false,
}: MazeGridProps) {
  const cols = maze.grid[0]?.length ?? 0;
  const overlay = useMemo(() => buildOverlay(result), [result]);

  return (
    <div
      role="group"
      aria-label="Maze grid"
      className="rounded-2xl border border-slate-200 bg-slate-100 p-2 sm:p-3"
    >
      <div
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {maze.grid.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const key = coordinateKey(rowIndex, colIndex);
            const isStart = sameCoordinate(maze.start, [rowIndex, colIndex]);
            const isEnd = sameCoordinate(maze.end, [rowIndex, colIndex]);
            const isWall = cell === 1;

            let stateClass: string;
            let stateLabel: string;

            if (isWall) {
              stateClass = 'bg-red-500';
              stateLabel = 'wall';
            } else if (isStart) {
              stateClass = 'bg-yellow-400 text-yellow-950';
              stateLabel = 'start';
            } else if (isEnd) {
              stateClass = 'bg-emerald-600 text-white';
              stateLabel = 'destination';
            } else if (overlay.path.has(key)) {
              stateClass = 'bg-green-500 text-white';
              stateLabel = 'final path';
            } else if (overlay.visited.has(key)) {
              stateClass = 'bg-blue-100 text-blue-700';
              stateLabel = 'visited';
            } else {
              stateClass = 'bg-white';
              stateLabel = 'walkable';
            }

            const content = isStart ? 'S' : isEnd ? 'E' : null;
            const position = `Row ${rowIndex + 1}, column ${colIndex + 1}`;
            const baseClass =
              'flex aspect-square select-none items-center justify-center rounded-[4px] text-[10px] font-bold leading-none sm:text-xs';
            const interactive = Boolean(onCellClick) && !disabled && !isStart && !isEnd;
            const interactiveClass = interactive
              ? 'cursor-pointer transition-colors hover:ring-2 hover:ring-blue-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
              : '';

            if (interactive && onCellClick) {
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={`${position}: ${stateLabel}. Click to toggle.`}
                  title={isWall ? 'Click to make walkable' : 'Click to add a wall'}
                  className={`${baseClass} ${stateClass} ${interactiveClass}`}
                  onClick={() => onCellClick(rowIndex, colIndex)}
                >
                  {content}
                </button>
              );
            }

            return (
              <div
                key={key}
                role="img"
                aria-label={`${position}: ${stateLabel}`}
                className={`${baseClass} ${stateClass}`}
              >
                {content}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
