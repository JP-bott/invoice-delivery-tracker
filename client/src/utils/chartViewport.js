// Presentation-only helpers: never aggregate, round, reorder or change report data.
export function chartPageSize(width, horizontal = false, seriesCount = 1) {
  if (horizontal) return width < 480 ? 5 : 10;
  const axisSpace = 80;
  const perCategory = seriesCount > 1 ? 86 : 52;
  return Math.max(1, Math.min(12, Math.floor((width - axisSpace) / perCategory)));
}
export function chartWindow(rows, requestedPage, pageSize) {
  const size = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.max(0, Math.min(pageCount - 1, Math.floor(requestedPage)));
  const start = page * size;
  return { page, pageCount, start, end: Math.min(start + size, rows.length), rows: rows.slice(start, start + size) };
}
export function chartDomain(rows, keys) {
  let min = 0, max = 0;
  for (const row of rows) for (const key of keys) {
    const value = Number(row[key]);
    if (Number.isFinite(value)) { min = Math.min(min, value); max = Math.max(max, value); }
  }
  return [min, max === min ? 1 : max];
}
export function shortenChartLabel(label, maxLength) {
  const chars = Array.from(String(label ?? ''));
  return chars.length <= maxLength ? chars.join('') : chars.slice(0, Math.max(0, maxLength - 1)).join('') + '…';
}
