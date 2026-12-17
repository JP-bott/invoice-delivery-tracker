import { describe, it, expect } from 'vitest';
import { chartPageSize, chartWindow, chartDomain, shortenChartLabel } from '../../client/src/utils/chartViewport.js';

describe('adaptive dashboard chart presentation', () => {
  it('fits fewer columns on a narrow screen, and more on a wide screen', () => {
    expect(chartPageSize(300)).toBe(4);
    expect(chartPageSize(1000)).toBe(12);
    expect(chartPageSize(300, false, 2)).toBeLessThan(chartPageSize(300));
    expect(chartPageSize(20)).toBe(1);
    expect(chartPageSize(320, true)).toBe(5);
    expect(chartPageSize(800, true)).toBe(10);
  });
  it('pages through all supplied data in order without changing values', () => {
    const rows = Array.from({ length: 103 }, (_, i) => ({ label: 'Item ' + i, value: i * 123.45 }));
    const snapshot = JSON.stringify(rows);
    const size = chartPageSize(320);
    const first = chartWindow(rows, 0, size);
    const all = Array.from({ length: first.pageCount }, (_, i) => chartWindow(rows, i, size).rows).flat();
    expect(all).toEqual(rows);
    expect(JSON.stringify(rows)).toBe(snapshot);
    expect(chartWindow(rows, 999, size).end).toBe(103);
    expect(chartWindow([], 20, size)).toMatchObject({ page: 0, start: 0, end: 0, rows: [] });
  });
  it('keeps axis scales consistent across pages and across multiple series', () => {
    expect(chartDomain([{ value: 1, collected: 0 }, { value: 20, collected: 35 }], ['value','collected'])).toEqual([0,35]);
    expect(chartDomain([{value: -10}, {value: 5}], ['value'])).toEqual([-10,5]);
    expect(chartDomain([{value: 0}], ['value'])).toEqual([0,1]);
  });
  it('shortens only visible axis labels and retains the source label', () => {
    const row = { label: 'Very long customer name' };
    expect(shortenChartLabel(row.label, 8)).toBe('Very lo…');
    expect(row.label).toBe('Very long customer name');
    expect(shortenChartLabel('Jan', 8)).toBe('Jan');
  });
});
