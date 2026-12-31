/** Format a millisecond duration for display without hiding tiny measurements. */
export function formatMs(value: number): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  if (value >= 100) {
    return `${value.toFixed(1)} ms`;
  }
  if (value >= 1) {
    return `${value.toFixed(2)} ms`;
  }
  return `${value.toFixed(3)} ms`;
}

/** Format an integer with thousands separators. */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

/** Pluralise a simple count label: 1 step, 2 steps. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}
