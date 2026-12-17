import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Table2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import DashboardTooltip from './DashboardTooltip.jsx';
import { chartPageSize, chartWindow, chartDomain, shortenChartLabel, chartMarkOpacity, chartSelection } from '../../utils/chartViewport.js';

const axis = { tick: { fill: 'var(--fg-muted)', fontSize: 11 }, axisLine: false, tickLine: false };
const compact = new Intl.NumberFormat('en-PH', { notation: 'compact', maximumFractionDigits: 1 });
const numericTick = value => compact.format(value);

export default function AdaptiveBarChart({ data, series, labelKey = 'label', horizontal = false, height = 260, ariaLabel, formatter, integer = false, legend = false }) {
  const root = useRef(null);
  const [width, setWidth] = useState(0);
  const [requestedPage, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [focusedSeries, setFocusedSeries] = useState(null);
  const [showTable, setShowTable] = useState(false);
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
  const inspection = chartSelection(data, selected, series, labelKey);
  const view = chartWindow(data, inspection ? Math.floor(inspection.index / pageSize) : requestedPage, pageSize);
  const domain = chartDomain(data, series.map(s => s.key));
  const activeIndex = hovered != null && hovered >= view.start && hovered < view.end ? hovered : inspection?.index;
  useEffect(() => { if (requestedPage !== view.page) setPage(view.page); }, [requestedPage, view.page]);
  useEffect(() => { if (selected !== null && selected >= data.length) setSelected(null); }, [selected, data.length]);
  const labelWidth = Math.max(86, Math.min(190, Math.floor((width || 320) * 0.38)));
  const labelChars = horizontal ? Math.floor((labelWidth - 12) / 6.5) : series.length > 1 ? 12 : 8;
  const labelTick = value => shortenChartLabel(value, labelChars);
  const chartHeight = horizontal ? Math.max(180, view.rows.length * 38 + 50) : height;
  const numericAxis = { ...axis, domain, tickFormatter: numericTick, allowDecimals: !integer, tickCount: horizontal && width < 480 ? 3 : 5 };
  const exact = (value, s) => formatter ? formatter(value, { name: s.name, dataKey: s.key }) : String(value ?? '—');
  const color = (s, row, index) => s.color ? s.color(row,index) : s.fill || 'var(--chart-1)';
  const selectMark = index => {
    if (!Number.isInteger(index) || index < 0 || index >= data.length) return;
    setSelected(current => current === index ? null : index);
    setHovered(null);
    setPage(Math.floor(index / pageSize));
  };
  const navigatePage = page => { setSelected(null); setHovered(null); setPage(page); };
  const reset = () => { setSelected(null); setHovered(null); setFocusedSeries(null); };
  const onKey = event => {
    if (event.key === 'Escape' && (inspection || focusedSeries != null)) {
      event.stopPropagation();
      reset();
    }
  };
  return <div ref={root} className="min-w-0 w-full" onKeyDown={onKey}>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs text-fg-muted">Select a bar to inspect its values.</span>
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={showTable} onClick={()=>setShowTable(v=>!v)}><Table2 size={14} aria-hidden="true" /> {showTable?'Hide data':'View data'}</button>
        {(inspection || focusedSeries != null) && <button type="button" className="btn btn-ghost btn-sm" onClick={reset}><RotateCcw size={14} aria-hidden="true" /> Reset selection</button>}
      </div>
    </div>
    {legend && <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label={ariaLabel+' series highlighting'}>
      {series.map(s=><button key={s.key} type="button" aria-pressed={focusedSeries===s.key} onClick={()=>setFocusedSeries(current=>current===s.key?null:s.key)} className={`btn btn-secondary btn-sm ${focusedSeries===s.key?'!border-brand':''}`}>
        <span className="h-2.5 w-2.5 rounded-sm" style={{background:s.fill||'var(--chart-1)'}} aria-hidden="true"/>{s.name||s.key}
      </button>)}
    </div>}
    <div style={{ height: chartHeight }} role="group" aria-label={ariaLabel} onMouseLeave={()=>setHovered(null)}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={view.rows} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 10, right: 12, bottom: 8, left: 0 }} barCategoryGap="22%">
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" horizontal={!horizontal} vertical={horizontal} />
          {horizontal
            ? <><XAxis type="number" {...numericAxis} /><YAxis type="category" dataKey={labelKey} width={labelWidth} {...axis} interval={0} tickFormatter={labelTick} /></>
            : <><XAxis dataKey={labelKey} {...axis} interval={0} tickFormatter={labelTick} /><YAxis {...numericAxis} width={58} /></>}
          <DashboardTooltip formatter={formatter} labelKey={labelKey} />
          {series.map(s => <Bar key={s.key} dataKey={s.key} name={s.name||s.key} fill={s.fill} maxBarSize={48} radius={horizontal ? [0,5,5,0] : [5,5,0,0]} isAnimationActive={false}
            cursor="pointer" onMouseEnter={(_,index)=>setHovered(view.start+index)} onMouseLeave={()=>setHovered(null)} onClick={(_,index)=>selectMark(view.start+index)}>
            {view.rows.map((row,index) => {
              const globalIndex=view.start+index;
              const pinned=inspection?.index===globalIndex;
              return <Cell key={globalIndex} fill={color(s,row,globalIndex)} fillOpacity={chartMarkOpacity(globalIndex,s.key,activeIndex,focusedSeries)}
                stroke={pinned?'var(--fg)':undefined} strokeWidth={pinned?1.2:0} />;
            })}
          </Bar>)}
        </BarChart>
      </ResponsiveContainer>
    </div>
    {view.pageCount > 1 && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2" role="group" aria-label={ariaLabel + ' navigation'}>
      <span className="text-xs text-fg-muted" aria-live="polite">Showing {view.start + 1}–{view.end} of {data.length}</span>
      <div className="flex items-center gap-1">
        <button type="button" className="btn btn-secondary btn-sm" disabled={view.page === 0} onClick={() => navigatePage(view.page - 1)} aria-label="Previous chart page"><ChevronLeft size={16} aria-hidden="true" /> Prev</button>
        <span className="px-1 text-xs tabular-nums text-fg-muted">{view.page + 1} / {view.pageCount}</span>
        <button type="button" className="btn btn-secondary btn-sm" disabled={view.page === view.pageCount - 1} onClick={() => navigatePage(view.page + 1)} aria-label="Next chart page">Next <ChevronRight size={16} aria-hidden="true" /></button>
      </div>
    </div>}
    <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3">
      <label className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        <span>Inspect category</span>
        <select className="input min-w-0 flex-1 !py-1.5 text-xs" aria-label={ariaLabel+' category'} value={inspection?String(inspection.index):''} onChange={e=>e.target.value===''?reset():selectMark(Number(e.target.value))}>
          <option value="">Choose a category</option>
          {data.map((row,index)=><option key={index} value={String(index)}>{row[labelKey]}</option>)}
        </select>
      </label>
      {inspection && <div className="mt-3 border-t border-line pt-2" aria-live="polite">
        <h3 className="break-words text-sm font-semibold text-fg">{inspection.label}</h3>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2">
          {inspection.values.map(s=><div key={s.key} className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-fg-muted"><span className="h-2 w-2 rounded-sm" style={{background:s.color}} aria-hidden="true"/>{s.name}</div>
            <div className="num break-all text-base font-semibold text-fg">{exact(s.value,s)}</div>
          </div>)}
        </div>
      </div>}
    </div>
    {showTable && <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-line">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{ariaLabel}: exact values for the current chart page</caption>
        <thead className="sticky top-0 bg-surface-2 text-xs text-fg-muted"><tr><th scope="col" className="p-2">Category</th>{series.map(s=><th scope="col" key={s.key} className="p-2 text-right">{s.name||s.key}</th>)}</tr></thead>
        <tbody>{view.rows.map((row,index)=><tr key={view.start+index} className={`border-t border-line ${inspection?.index===view.start+index?'bg-surface-2':''}`}>
          <th scope="row" className="p-2 font-normal"><button type="button" className="break-words text-left text-brand-ink hover:underline" aria-pressed={inspection?.index===view.start+index} onClick={()=>selectMark(view.start+index)}>{row[labelKey]}</button></th>
          {series.map(s=><td key={s.key} className="num p-2 text-right">{exact(row[s.key],s)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}
