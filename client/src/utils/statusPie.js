// Presentation only. The API remains authoritative for invoice classification.
export const STATUS_SERIES = [
  { key: 'upcoming', label: 'Upcoming', color: 'var(--chart-1)' },
  { key: 'overdue', label: 'Past Due', color: 'var(--chart-negative)' },
  { key: 'paid', label: 'Paid', color: 'var(--chart-positive)' },
];
export function statusPieData(counts = {}) {
  const rows = STATUS_SERIES.map(s => ({ ...s, count: Number(counts[s.key] || 0) }));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  let start = 0;
  const slices = rows.map(row => {
    const share = total > 0 ? row.count / total : 0;
    const end = start + share;
    const result = { ...row, share, start, end };
    start = end;
    return result;
  });
  return { total, slices };
}
export function piePoint(turn, radius, center = 128) {
  const angle = turn * Math.PI * 2 - Math.PI / 2;
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
}
export function ringPath(start, end, outer = 104, inner = 62, center = 128) {
  const fraction = end - start;
  if (fraction <= 0) return '';
  const point = (turn, radius) => piePoint(turn, radius, center).join(' ');
  // A full circle needs two SVG arcs (a single arc with equal endpoints draws nothing).
  if (fraction >= 1 - 1e-12) {
    const half = start + 0.5;
    return `M ${point(start,outer)} A ${outer} ${outer} 0 0 1 ${point(half,outer)} A ${outer} ${outer} 0 0 1 ${point(start,outer)} L ${point(start,inner)} A ${inner} ${inner} 0 0 0 ${point(half,inner)} A ${inner} ${inner} 0 0 0 ${point(start,inner)} Z`;
  }
  const large = fraction > .5 ? 1 : 0;
  return `M ${point(start,outer)} A ${outer} ${outer} 0 ${large} 1 ${point(end,outer)} L ${point(end,inner)} A ${inner} ${inner} 0 ${large} 0 ${point(start,inner)} Z`;
}
