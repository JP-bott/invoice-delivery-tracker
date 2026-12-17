import { useId, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { statusPieData, ringPath, piePoint } from '../../utils/statusPie.js';

const number = new Intl.NumberFormat('en-PH');
const percent = new Intl.NumberFormat('en-PH', { style: 'percent', maximumFractionDigits: 1 });
const shareLabel = share => share > 0 && share < .001 ? '<0.1%' : percent.format(share);

// The chart only consumes the existing report counts. Legend buttons duplicate the
// pointer targets for keyboard and touch access, including categories with zero invoices.
export default function InvoiceStatusPie({ counts, onDetails, periodLabel }) {
  const titleId = useId();
  const legendRefs = useRef({});
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const { total, slices } = statusPieData(counts);
  const active = slices.find(s => s.key === (hovered || selected));
  const pick = key => {
    setSelected(key);
    setHovered(null);
    // Return focus to an HTML button when the existing drill-down dialog closes.
    legendRefs.current[key]?.focus();
    onDetails(key);
  };
  const reset = () => { setSelected(null); setHovered(null); };
  return <section className="card card-pad min-w-0" aria-labelledby={titleId}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 id={titleId} className="section-title">Invoice status breakdown</h2>
        <p className="mt-1 text-xs text-fg-muted">{periodLabel} · Current status of invoices issued in this period</p>
      </div>
      {selected && <button type="button" className="btn btn-ghost btn-sm" onClick={reset}><RotateCcw size={14} aria-hidden="true" /> Reset selection</button>}
    </div>
    <div className="mt-4 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[300px]">
        <svg viewBox="0 0 256 256" className="block h-auto w-full" aria-hidden="true">
          <circle cx="128" cy="128" r="83" fill="none" stroke="var(--chart-grid)" strokeWidth="42" />
          {slices.filter(s=>s.count>0).map(s => {
            const [x,y] = piePoint((s.start+s.end)/2,83);
            const isActive = active?.key === s.key;
            return <g key={s.key} opacity={active && !isActive ? .24 : 1} className="motion-safe:transition-opacity motion-safe:duration-150">
              <path d={ringPath(s.start,s.end,isActive?108:104,62)} fill={s.color} className="cursor-pointer" onPointerEnter={()=>setHovered(s.key)} onPointerLeave={()=>setHovered(null)} onClick={()=>pick(s.key)}>
                <title>{s.label}: {number.format(s.count)} invoices ({shareLabel(s.share)})</title>
              </path>
              {s.share>=.12 && <text x={x} y={y} dominantBaseline="middle" textAnchor="middle" fontSize="12" fontWeight="700" fill="#172033" pointerEvents="none">{shareLabel(s.share)}</text>}
            </g>;
          })}
          <text x="128" y="113" textAnchor="middle" fontSize="11" fill="var(--fg-muted)" pointerEvents="none">{active ? active.label : 'Classified invoices'}</text>
          <text x="128" y="139" textAnchor="middle" fontSize={number.format(active?.count ?? total).length>7?19:27} fontWeight="700" fill="var(--fg)" pointerEvents="none">{number.format(active?.count ?? total)}</text>
          <text x="128" y="155" textAnchor="middle" fontSize="11" fill="var(--fg-muted)" pointerEvents="none">{active ? shareLabel(active.share)+' of total' : total ? 'Total' : 'No classified invoices'}</text>
        </svg>
      </div>
      <div className="min-w-0 space-y-2">
        <div className="flex items-center justify-between gap-2 px-1 text-[11px] font-medium text-fg-muted"><span>Status</span><span>Count / share</span></div>
        {slices.map(s=><button key={s.key} ref={el=>{legendRefs.current[s.key]=el}} type="button" aria-label={`View ${s.label}: ${number.format(s.count)} invoices, ${shareLabel(s.share)} of total`} aria-haspopup="dialog"
          onPointerEnter={()=>setHovered(s.key)} onPointerLeave={()=>setHovered(null)} onFocus={()=>setHovered(s.key)} onBlur={()=>setHovered(null)} onClick={()=>pick(s.key)}
          className={`group w-full rounded-xl border p-3 text-left focus-visible:outline-2 focus-visible:outline-brand ${active?.key===s.key?'border-line-strong bg-surface-2':'border-line bg-surface hover:bg-surface-2'}`}>
          <span className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{background:s.color}} aria-hidden="true"/><span className="text-sm font-medium text-fg">{s.label}</span></span>
            <span className="flex shrink-0 items-center gap-1.5"><span className="num text-sm font-semibold text-fg">{number.format(s.count)}</span><span className="num text-xs text-fg-muted">{shareLabel(s.share)}</span><ArrowUpRight size={13} className="text-fg-subtle group-hover:text-fg" aria-hidden="true"/></span>
          </span>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true"><span className="block h-full rounded-full" style={{width:(s.share*100)+'%',background:s.color}}/></span>
        </button>)}
      </div>
    </div>
    <p className="mt-3 border-t border-line pt-3 text-xs text-fg-muted">Hover to highlight a status. Select a slice or status row to view its invoices. Percentages are based on classified invoices only.</p>
  </section>;
}
