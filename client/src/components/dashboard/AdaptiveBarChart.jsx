import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import DashboardTooltip from './DashboardTooltip.jsx';
import { chartPageSize, chartWindow, chartDomain, shortenChartLabel } from '../../utils/chartViewport.js';

const axis = { tick: { fill: 'var(--fg-muted)', fontSize: 11 }, axisLine: false, tickLine: false };
const compact = new Intl.NumberFormat('en-PH', { notation: 'compact', maximumFractionDigits: 1 });
const numericTick = value => compact.format(value);

export default function AdaptiveBarChart({ data, series, labelKey = 'label', horizontal = false, height = 260, ariaLabel, formatter, integer = false, legend = false }) {
  const root = useRef(null);
  const [width, setWidth] = useState(0);
  const [requestedPage, setPage] = useState(0);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => setWidth(Math.floor(element.getBoundingClientRect().width));
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const pageSize = chartPageSize(width || 320, horizontal, series.length);
  const view = chartWindow(data, requestedPage, pageSize);
  const domain = chartDomain(data, series.map(s => s.key));
  // Keep the selected page valid when the window is resized or the data shrinks.
  useEffect(() => { if (requestedPage !== view.page) setPage(view.page); }, [requestedPage, view.page]);
  const labelWidth = Math.max(86, Math.min(190, Math.floor((width || 320) * 0.38)));
  const labelChars = horizontal ? Math.floor((labelWidth - 12) / 6.5) : series.length > 1 ? 12 : 8;
  const labelTick = value => shortenChartLabel(value, labelChars);
  const chartHeight = horizontal ? Math.max(180, view.rows.length * 38 + 50) : height;
  const numericAxis = { ...axis, domain, tickFormatter: numericTick, allowDecimals: !integer, tickCount: horizontal && width < 480 ? 3 : 5 };
  return <div ref={root} className="min-w-0 w-full">
    <div style={{ height: chartHeight }} role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={view.rows} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 10, right: 12, bottom: 8, left: 0 }} barCategoryGap="22%">
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" horizontal={!horizontal} vertical={horizontal} />
          {horizontal
            ? <><XAxis type="number" {...numericAxis} /><YAxis type="category" dataKey={labelKey} width={labelWidth} {...axis} interval={0} tickFormatter={labelTick} /></>
            : <><XAxis dataKey={labelKey} {...axis} interval={0} tickFormatter={labelTick} /><YAxis {...numericAxis} width={58} /></>}
          <DashboardTooltip formatter={formatter} labelKey={labelKey} />
          {legend && <Legend />}
          {series.map(s => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.fill} maxBarSize={48} radius={horizontal ? [0,5,5,0] : [5,5,0,0]} isAnimationActive={false}>
            {s.color && view.rows.map((row, index) => <Cell key={view.start + index} fill={s.color(row, view.start + index)} />)}
          </Bar>)}
        </BarChart>
      </ResponsiveContainer>
    </div>
    {view.pageCount > 1 && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2" role="group" aria-label={ariaLabel + ' navigation'}>
      <span className="text-xs text-fg-muted" aria-live="polite">Showing {view.start + 1}–{view.end} of {data.length}</span>
      <div className="flex items-center gap-1">
        <button type="button" className="btn btn-secondary btn-sm" disabled={view.page === 0} onClick={() => setPage(view.page - 1)} aria-label="Previous chart page"><ChevronLeft size={16} aria-hidden="true" /> Prev</button>
        <span className="px-1 text-xs tabular-nums text-fg-muted">{view.page + 1} / {view.pageCount}</span>
        <button type="button" className="btn btn-secondary btn-sm" disabled={view.page === view.pageCount - 1} onClick={() => setPage(view.page + 1)} aria-label="Next chart page">Next <ChevronRight size={16} aria-hidden="true" /></button>
      </div>
    </div>}
  </div>;
}
