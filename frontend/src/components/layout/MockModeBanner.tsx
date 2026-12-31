import { Info } from 'lucide-react';

import { isMockMode } from '../../services/api';

/**
 * Clearly marks the UI as running on static mock data. Hidden when the
 * frontend is configured to call the real backend.
 */
export function MockModeBanner() {
  if (!isMockMode) {
    return null;
  }

  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-semibold">Mock API mode.</span> The frontend is
        using static sample data for independent development. Paths, visited
        cells, and timings on this page are illustrative — not measured — and
        the sample maze is fixed. Set{' '}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
          VITE_USE_MOCK_API=false
        </code>{' '}
        to call the FastAPI backend.
      </p>
    </div>
  );
}
