import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react';

import { AlgorithmSelector } from '../components/controls/AlgorithmSelector';
import { MockModeBanner } from '../components/layout/MockModeBanner';
import { PageHeader } from '../components/layout/PageHeader';
import { MazeGrid } from '../components/maze/MazeGrid';
import { MazeLegend } from '../components/maze/MazeLegend';
import { useMazeSolver } from '../hooks/useMazeSolver';
import { isMockMode } from '../services/api';
import { getAlgorithmOption } from '../utils/algorithms';
import { formatMs, formatNumber } from '../utils/format';

type StatusTone = 'idle' | 'loading' | 'success' | 'warning' | 'error';

const STATUS_STYLES: Record<StatusTone, { container: string; icon: string }> = {
  idle: {
    container: 'border-slate-200 bg-slate-50 text-slate-700',
    icon: 'text-slate-500',
  },
  loading: {
    container: 'border-blue-100 bg-blue-50 text-blue-800',
    icon: 'text-blue-600',
  },
  success: {
    container: 'border-emerald-100 bg-emerald-50 text-emerald-800',
    icon: 'text-emerald-600',
  },
  warning: {
    container: 'border-amber-100 bg-amber-50 text-amber-900',
    icon: 'text-amber-600',
  },
  error: {
    container: 'border-red-100 bg-red-50 text-red-800',
    icon: 'text-red-600',
  },
};

function StatusIcon({ tone, className }: { tone: StatusTone; className: string }) {
  if (tone === 'loading') {
    return <Loader2 className={`h-4 w-4 shrink-0 animate-spin ${className}`} aria-hidden="true" />;
  }
  if (tone === 'success') {
    return <CheckCircle2 className={`h-4 w-4 shrink-0 ${className}`} aria-hidden="true" />;
  }
  if (tone === 'warning' || tone === 'error') {
    return <AlertCircle className={`h-4 w-4 shrink-0 ${className}`} aria-hidden="true" />;
  }
  return <Info className={`h-4 w-4 shrink-0 ${className}`} aria-hidden="true" />;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
        {value}
      </dd>
    </div>
  );
}

/** Solver page: grid + controls + status/performance panel. */
export function SolverPage() {
  const {
    maze,
    algorithm,
    result,
    isGenerating,
    isSolving,
    isBusy,
    error,
    setAlgorithm,
    generate,
    solve,
    reset,
    toggleWall,
  } = useMazeSolver();

  let tone: StatusTone = 'idle';
  let statusText = 'Loading a maze…';

  if (error) {
    tone = 'error';
    statusText = error;
  } else if (isGenerating) {
    tone = 'loading';
    statusText = 'Generating a new maze…';
  } else if (isSolving) {
    tone = 'loading';
    statusText = `Solving with ${getAlgorithmOption(algorithm).label}…`;
  } else if (result) {
    const label = getAlgorithmOption(result.algorithm).label;
    if (result.found) {
      tone = 'success';
      statusText = `Path found with ${label} — ${result.path_length} steps and ${result.explored_nodes} nodes explored.`;
    } else {
      tone = 'warning';
      statusText = `No path found. ${label} explored ${result.explored_nodes} nodes.`;
    }
  } else if (maze) {
    tone = 'idle';
    statusText = 'Ready. Choose an algorithm and press Solve maze.';
  }

  const statusStyle = STATUS_STYLES[tone];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Interactive solver"
        title="Maze Solver"
        description="Generate a maze, choose an algorithm, and visualize the search. Visited cells are shown in light blue; the final path is green."
      />

      <MockModeBanner />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section
          aria-labelledby="maze-heading"
          className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2
                id="maze-heading"
                className="text-base font-semibold text-slate-900"
              >
                Maze grid
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isMockMode
                  ? 'Fixed sample maze in mock mode.'
                  : 'Click a cell to toggle a wall. Start and destination stay fixed.'}
              </p>
            </div>
            {maze ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {maze.grid[0].length} × {maze.grid.length}
              </span>
            ) : null}
          </div>

          {maze ? (
            <MazeGrid
              maze={maze}
              result={result}
              disabled={isBusy}
              onCellClick={isMockMode ? undefined : toggleWall}
            />
          ) : (
            <div className="flex min-h-72 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm text-slate-500">
              {isGenerating ? 'Generating maze…' : 'No maze loaded yet.'}
            </div>
          )}

          <MazeLegend className="mt-4" />
        </section>

        <aside className="space-y-4">
          <section
            aria-labelledby="algorithm-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2
              id="algorithm-heading"
              className="text-base font-semibold text-slate-900"
            >
              Algorithm
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose a search strategy.
            </p>

            <div className="mt-4">
              <AlgorithmSelector
                value={algorithm}
                onChange={setAlgorithm}
                disabled={isBusy || !maze}
              />
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={() => void solve()}
                disabled={!maze || isBusy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {isSolving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
                {isSolving ? 'Solving…' : 'Solve maze'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void generate()}
                  disabled={isBusy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isGenerating ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                  )}
                  Generate maze
                </button>
                <button
                  type="button"
                  onClick={reset}
                  disabled={isBusy || (!result && !error)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset
                </button>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="status-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2
              id="status-heading"
              className="text-base font-semibold text-slate-900"
            >
              Status
            </h2>

            <div
              role="status"
              aria-live="polite"
              className={`mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-5 ${statusStyle.container}`}
            >
              <StatusIcon tone={tone} className={statusStyle.icon} />
              <p>{statusText}</p>
            </div>

            {result ? (
              <dl className="mt-4 grid grid-cols-2 gap-2.5">
                <Stat
                  label="Path length"
                  value={
                    result.found
                      ? `${formatNumber(result.path_length)} steps`
                      : '—'
                  }
                />
                <Stat
                  label="Explored nodes"
                  value={formatNumber(result.explored_nodes)}
                />
                <Stat
                  label="Visited cells"
                  value={formatNumber(result.visited.length)}
                />
                <Stat
                  label={isMockMode ? 'Time (mock)' : 'Execution time'}
                  value={formatMs(result.execution_time_ms)}
                />
              </dl>
            ) : null}

            {isMockMode && result ? (
              <p className="mt-3 text-xs leading-5 text-amber-700">
                Mock values are illustrative and not measured.
              </p>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
