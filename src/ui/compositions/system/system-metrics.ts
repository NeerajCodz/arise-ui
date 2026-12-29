/** Exact caller-supplied metric values; no inferred or clamped progress. */
type MetricBase = { readonly id: string; readonly label: string };
export type SystemMetricItem =
  | (MetricBase & { readonly kind: 'text'; readonly value: string })
  | (MetricBase & { readonly kind: 'ratio'; readonly value: number; readonly max: number })
  | (MetricBase & { readonly kind: 'progress'; readonly value: number });

export function validateSystemMetricItems(items: readonly SystemMetricItem[]): void {
  if (!Array.isArray(items)) throw new RangeError('Metrics require an array');
  const ids = new Set<string>();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) throw new RangeError('Metric IDs must be nonblank and unique');
    if (typeof item.label !== 'string' || !item.label.trim()) throw new RangeError('Metric label must be nonblank');
    if (item.kind === 'text') {
      if (typeof item.value !== 'string' || !item.value.trim()) throw new RangeError('Text metric must be nonblank');
    } else if (item.kind === 'ratio') {
      if (!Number.isFinite(item.value) || !Number.isFinite(item.max) || item.max <= 0 || item.value < 0 || item.value > item.max) throw new RangeError('Ratio metric must be within a positive finite total');
    } else if (item.kind === 'progress') {
      if (!Number.isFinite(item.value) || item.value < 0 || item.value > 100) throw new RangeError('Progress metric must be in 0–100');
    } else throw new RangeError('Unknown metric kind');
    ids.add(item.id);
  }
}

export function systemMetricLabel(item: SystemMetricItem): string {
  switch (item.kind) {
    case 'text': return item.value;
    case 'ratio': return `${item.value} / ${item.max}`;
    case 'progress': return `${item.value}%`;
  }
}
