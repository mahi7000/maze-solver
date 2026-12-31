import type { AlgorithmName } from '../../types/api';
import { ALGORITHM_OPTIONS } from '../../utils/algorithms';

interface AlgorithmSelectorProps {
  value: AlgorithmName;
  onChange: (algorithm: AlgorithmName) => void;
  disabled?: boolean;
}

/** Segmented radio group for choosing one of the four algorithms. */
export function AlgorithmSelector({
  value,
  onChange,
  disabled = false,
}: AlgorithmSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Pathfinding algorithm"
      className="grid grid-cols-2 gap-2"
    >
      {ALGORITHM_OPTIONS.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.id)}
            className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 ${
              selected
                ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span className="block text-sm font-semibold">{option.label}</span>
            <span className="mt-0.5 block text-[11px] leading-4 opacity-80">
              {option.tagline}
            </span>
          </button>
        );
      })}
    </div>
  );
}
