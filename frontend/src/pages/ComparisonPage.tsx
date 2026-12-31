import { AlertCircle, BarChart3, Loader2 } from 'lucide-react';

import {
  ComparisonTable,
} from '../components/comparison/ComparisonTable';
import {
  PerformanceChart,
  type ChartItem,
} from '../components/comparison/PerformanceChart';
import { MockModeBanner } from '../components/layout/MockModeBanner';
import { PageHeader } from '../components/layout/PageHeader';
import { useComparison } from '../hooks/useComparison';
import { isMockMode } from '../services/api';
import type { SolveResponse } from '../types/api';
import { getAlgorithmOption } from '../utils/algorithms';
import { formatMs, formatNumber, pluralize } from '../utils/format';

function toChartItems(
  results: SolveResponse[],
  valueFor: (result: SolveResponse) => number,
): ChartItem[] {
  return results.map((result) => {
    const option = getAlgorithmOption(result.algorithm);
    return {
      label: option.label,
      value: valueFor(result),
      barClassName: option.barClass,
    };
  });
}

/** Comparison page: runs all algorithms on a fresh maze and charts the results. */
export function ComparisonPage() {
  const { response, isLoading, error, run } = useComparison();

  const results = response?.results ?? [];
  const timeItems = toChartItems(results, (result) => result.execution_time_ms);
  const visitedItems = toChartItems(results, (result) => result.visited.length);
  const pathItems = toChartItems(results, (result) => result.path_length);

  const mockDescription = 'Mock fixture values — not measured.';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Performance"
        title="Algorithm comparison"
        description="Run all four algorithms on the same generated maze and compare execution time, visited and explored nodes, and path length."
      />

      <MockModeBanner />

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Run all four algorithms
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
            A fresh 11 × 11 maze is generated, then BFS, DFS, Dijkstra, and A*
            each solve it and return the same result contract.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void run()}
          disabled={isLoading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-blue-300"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          )}
          {isLoading ? 'Running comparison…' : 'Run comparison'}
        </button>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-semibold">Comparison failed.</span> {error}
          </p>
        </div>
      ) : null}

      {!response && !isLoading && !error ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <BarChart3 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No comparison yet
          </h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-slate-600">
            Press <span className="font-medium text-slate-800">Run comparison</span>{' '}
            to see the comparison table and charts here.
          </p>
        </section>
      ) : null}

      {response ? (
        <>
          <ComparisonTable
            results={response.results}
            runs={response.runs}
            fastestAlgorithm={response.fastest_algorithm}
            isMock={isMockMode}
          />

          <div className="grid gap-4 lg:grid-cols-3">
            <PerformanceChart
              title="Execution time"
              description={
                isMockMode
                  ? mockDescription
                  : `Mean wall-clock time${response.runs > 1 ? ` over ${response.runs} runs` : ''}, measured on the backend.`
              }
              items={timeItems}
              formatValue={formatMs}
            />
            <PerformanceChart
              title="Visited nodes"
              description={
                isMockMode
                  ? mockDescription
                  : 'Cells discovered during each search.'
              }
              items={visitedItems}
              formatValue={(value) => `${formatNumber(value)} cells`}
            />
            <PerformanceChart
              title="Path length"
              description={
                isMockMode
                  ? mockDescription
                  : 'Number of edges in the final path.'
              }
              items={pathItems}
              formatValue={(value) =>
                value === 0 ? 'No path' : pluralize(value, 'step')
              }
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
