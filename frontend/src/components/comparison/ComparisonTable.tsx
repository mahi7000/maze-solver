import type { AlgorithmName, SolveResponse } from '../../types/api';
import { getAlgorithmOption } from '../../utils/algorithms';
import { formatMs, formatNumber } from '../../utils/format';

interface ComparisonTableProps {
  results: SolveResponse[];
  runs: number;
  fastestAlgorithm?: AlgorithmName | null;
  /** Show the mock-data disclosure badge and footnote. */
  isMock: boolean;
}

/** Tabular comparison of algorithm results from POST /performance/compare. */
export function ComparisonTable({
  results,
  runs,
  fastestAlgorithm = null,
  isMock,
}: ComparisonTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Results</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {runs === 1
              ? 'One timed run per algorithm.'
              : `Mean of ${runs} timed runs per algorithm.`}
          </p>
        </div>
        {isMock ? (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
            Mock data · not measured
          </span>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <caption className="sr-only">
            Algorithm comparison: found status, path length, explored nodes,
            visited nodes, and execution time.
          </caption>
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">
                Algorithm
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Path found
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Path length
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Explored nodes
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Visited nodes
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Time{isMock ? ' (mock)' : ''}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.map((result) => {
              const option = getAlgorithmOption(result.algorithm);
              const isFastest =
                !isMock && fastestAlgorithm === result.algorithm;
              return (
                <tr key={result.algorithm}>
                  <th scope="row" className="px-5 py-3.5 font-medium text-slate-800">
                    <span className="flex flex-wrap items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${option.barClass}`}
                        aria-hidden="true"
                      />
                      <span>{option.label}</span>
                      {isFastest ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          Fastest
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-xs font-normal text-slate-400">
                      {option.name}
                    </span>
                  </th>
                  <td className="px-4 py-3.5">
                    {result.found ? (
                      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Yes
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        No
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                    {result.found ? formatNumber(result.path_length) : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                    {formatNumber(result.explored_nodes)}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                    {formatNumber(result.visited.length)}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                    {formatMs(result.execution_time_ms)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isMock ? (
        <p className="border-t border-amber-100 bg-amber-50 px-5 py-3 text-xs leading-5 text-amber-900">
          Mock data only: these timings and counts are static illustrative
          fixtures and were not measured from real runs. Real results appear
          once the backend algorithms and comparison endpoint are implemented.
        </p>
      ) : null}
    </section>
  );
}
