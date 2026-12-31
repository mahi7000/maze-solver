const LEGEND_ITEMS = [
  { label: 'Start', swatch: 'bg-yellow-400 border-yellow-500' },
  { label: 'Destination', swatch: 'bg-emerald-600 border-emerald-700' },
  { label: 'Wall', swatch: 'bg-red-500 border-red-600' },
  { label: 'Visited', swatch: 'bg-blue-100 border-blue-200' },
  { label: 'Final path', swatch: 'bg-green-500 border-green-600' },
  { label: 'Walkable', swatch: 'bg-white border-slate-300' },
];

/** Colour key for the maze grid. */
export function MazeLegend({ className = '' }: { className?: string }) {
  return (
    <ul
      aria-label="Maze legend"
      className={`flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 ${className}`}
    >
      {LEGEND_ITEMS.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            className={`h-3 w-3 rounded-[3px] border ${item.swatch}`}
            aria-hidden="true"
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
