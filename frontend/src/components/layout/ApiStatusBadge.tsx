import type { BackendStatus } from '../../hooks/useBackendHealth';
import { useBackendHealth } from '../../hooks/useBackendHealth';
import { API_BASE_URL } from '../../services/api';

const STATUS_STYLES: Record<
  BackendStatus,
  { dot: string; label: string; pulse?: boolean }
> = {
  checking: { dot: 'bg-slate-400', label: 'Checking API…', pulse: true },
  mock: { dot: 'bg-amber-500', label: 'Mock API' },
  online: { dot: 'bg-emerald-500', label: 'API connected' },
  offline: { dot: 'bg-red-500', label: 'API offline' },
};

/**
 * Calls the health endpoint through the API service and shows a compact
 * connection indicator in the layout header.
 */
export function ApiStatusBadge() {
  const { status, version, service } = useBackendHealth();
  const style = STATUS_STYLES[status];

  let title: string;
  if (status === 'offline') {
    title = `Could not reach ${API_BASE_URL}. Start the FastAPI backend on port 8000 or enable mock mode.`;
  } else if (status === 'mock') {
    title =
      'Mock mode: static sample responses. Set VITE_USE_MOCK_API=false to use the FastAPI backend.';
  } else if (status === 'online') {
    title = `${service ?? 'Maze Solver API'} v${version ?? '?'} at ${API_BASE_URL}`;
  } else {
    title = `Checking ${API_BASE_URL}…`;
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600"
      title={title}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${style.dot} ${style.pulse ? 'animate-pulse' : ''}`}
        aria-hidden="true"
      />
      {style.label}
    </span>
  );
}
