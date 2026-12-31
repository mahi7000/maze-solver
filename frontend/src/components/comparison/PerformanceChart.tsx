import { formatNumber } from '../../utils/format';

export interface ChartItem {
  label: string;
  value: number;
  barClassName: string;
}

interface PerformanceChartProps {
  title: string;
  description?: string;
  /** Unit appended when no custom formatter is supplied. */
  unit?: string;
  items: ChartItem[];
  formatValue?: (value: number) => string;
}

/**
 * Dependency-free horizontal bar chart for the comparison page.
 * Bars are plain divs sized relative to the largest value in the series.
 */
export function PerformanceChart({
  title,
  description,
  unit = '',
  items,
  formatValue,
}: PerformanceChartProps) {
  const maxValue = Math.max(...items.map((item) => item.value), 1);
  const format = (value: number) =>
    formatValue ? formatValue(value) : `${formatNumber(value)}${unit}`;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description ? (
        <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
      ) : null}

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No data available.</p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {items.map((item) => {
            const widthPercent =
              item.value <= 0
                ? 0
                : Math.max((item.value / maxValue) * 100, 5);
            return (
              <li key={item.label}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="tabular-nums text-slate-600">
                    {format(item.value)}
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                  aria-hidden="true"
                >
                  <div
                    className={`h-full rounded-full ${item.barClassName}`}
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
