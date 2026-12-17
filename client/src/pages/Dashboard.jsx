import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, CalendarDays, RefreshCw } from 'lucide-react';
import Modal from '../components/Modal.jsx';
import DashboardTooltip from '../components/dashboard/DashboardTooltip.jsx';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer } from 'recharts';
import AdaptiveBarChart from '../components/dashboard/AdaptiveBarChart.jsx';
import { api, peso, qs } from '../utils/api.js';
import { today } from '../utils/dates.js';
import { dashboardBounds } from '../../../shared/dashboardReport.js';
import { EmptyState, PageHeader, Skeleton } from '../components/ui.jsx';

const VALID=['month','quarter','year'];
const defaultFilters=[{key:'dateRange',label:'Date range',enabled:true,required:true,control:'select',options:VALID.map(value=>({value,label:value}))}];
const filterOptions=(def,opts)=>def.source?(opts[def.source]||[]).map(value=>({value,label:value})):def.options||[];
function DashboardFilter({def,value,onChange,opts,bounds}) {
 if(def.key==='dateRange')return <select aria-label="Date range" className="input !w-auto min-w-44" value={value} onChange={e=>onChange(e.target.value)}><option value="month">This Month</option><option value="quarter">This Quarter – Q{bounds.quarter}</option><option value="year">This Year</option></select>;
 if(def.control==='select')return <select aria-label={def.aria_label||def.label} className="input !w-auto max-w-52" value={value||''} onChange={e=>onChange(e.target.value)}><option value="">{def.all_label||`All ${def.label}`}</option>{filterOptions(def,opts).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>;
 return <input aria-label={def.label} className="input !w-auto max-w-52" type={def.control==='number'?'number':def.control==='date'?'date':'text'} placeholder={def.label} value={value||''} onChange={e=>onChange(e.target.value)}/>;
}
const tones={success:'text-success-ink bg-success-soft',danger:'text-danger-ink bg-danger-soft',brand:'text-brand-ink bg-brand-soft',warning:'text-warning-ink bg-warning-soft'};
const currency=v=>peso(v||0);
const asNumber=v=>new Intl.NumberFormat('en-PH',{maximumFractionDigits:2}).format(v||0);
const colors=['var(--chart-1)','var(--chart-2)','var(--chart-3)','var(--chart-4)','var(--chart-5)'];
function Tile({title,value,subtitle,tone='brand',onClick}) {
  const Inner=<><div className="flex items-start justify-between gap-2"><span className="text-sm text-fg-muted">{title}</span><span className={`rounded-lg px-2 py-1 text-xs font-semibold ${tones[tone]}`}>{tone==='danger'?'Attention':tone==='success'?'Good':'Overview'}</span></div>
    <p className="num mt-3 break-all text-2xl font-semibold tracking-tight text-fg">{value}</p>
    {subtitle&&<p className="mt-1 text-xs text-fg-muted">{subtitle}</p>}</>;
  return onClick?<button type="button" onClick={onClick} className="card card-pad block w-full text-left transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand">{Inner}</button>:
    <div className="card card-pad">{Inner}</div>;
}
const ChartBox=({title,description,children,className=''})=><section className={`card card-pad min-w-0 ${className}`}><h2 className="section-title">{title}</h2>{description&&<p className="mt-1 text-xs text-fg-muted">{description}</p>}<div className="mt-4">{children}</div></section>;
const Empty=({label='No invoices in this period'})=><EmptyState compact icon={BarChart3} title={label} description="Records will appear here when invoices are added."/>;
const List=({rows=[],onOpen,empty='No matching invoices'})=><div className="max-h-72 overflow-auto">{!rows.length?<Empty label={empty}/>:<table className="w-full min-w-[360px] text-left text-sm"><thead><tr className="border-b border-line text-xs text-fg-muted"><th className="p-2">Invoice</th><th className="p-2">Client</th><th className="p-2">Due / Delivered</th><th className="p-2 text-right">Amount</th></tr></thead><tbody>{rows.map(row=><tr key={row.id} className="border-b border-line/50"><td className="p-2"><button className="font-medium text-brand-ink hover:underline" onClick={()=>onOpen(row)}>{row.invoice_no}</button></td><td className="max-w-[160px] truncate p-2">{row.client_name}</td><td className="p-2 text-xs text-fg-muted">{row.due_date||row.delivery_date||'—'}</td><td className="p-2 text-right tabular-nums">{currency(row.outstanding||row.amount_paid)}</td></tr>)}</tbody></table>}</div>;
function MoneyBars({items=[],dataKey='value',horizontal=false,max=10,formatter,integer=false}) {
 const data=items.slice(0,max);
 if(!data.length)return <Empty/>;
 return <AdaptiveBarChart data={data} labelKey={horizontal?'name':'label'} horizontal={horizontal} ariaLabel={`Bar chart of ${dataKey}`} formatter={formatter||(dataKey==='quantity'?asNumber:currency)} integer={integer}
   series={[{key:dataKey,color:(_row,index)=>colors[index%colors.length]}]}/>;
}
const names=xs=>xs.map(x=>x.label||x.name).join(', ')||'—';
function YearView({d,open}) {
 const months=d.monthly;const best=d.highlights.bestMonths;const low=d.highlights.lowestMonths;
 const highKeys=new Set(best.map(x=>x.key)),lowKeys=new Set(low.map(x=>x.key));
 return <div className="space-y-4">
 <div className="grid gap-3 sm:grid-cols-3">
 <Tile title="Total Sales This Year" value={currency(d.kpis.totalSales)} subtitle={`${d.kpis.invoiceCount} invoices`}/>
 <Tile title="Best month" value={names(best)} subtitle={best.length?currency(best[0].value):'—'} tone="success"/>
 <Tile title="Top client" value={names(d.highlights.topClients)} subtitle={d.highlights.topClients.length?currency(d.highlights.topClients[0].value):'—'}/>
 </div>
 <ChartBox title="Monthly Sales" description="Total sales by month, including months with zero sales">
 <AdaptiveBarChart data={months} height={290} ariaLabel="Monthly sales column chart" formatter={currency} series={[{key:'value',name:'Sales',color:m=>highKeys.has(m.key)?'var(--chart-positive)':lowKeys.has(m.key)?'var(--chart-caution)':'var(--chart-1)'}]}/>
 <div className="mt-3 flex flex-wrap gap-3 text-xs text-fg-muted"><span className="text-success-ink">Highest: {names(best)} · {best.length?currency(best[0].value):'—'}</span><span className="text-warning-ink">Lowest: {names(low)} · {low.length?currency(low[0].value):'—'}</span></div></ChartBox>
 <div className="grid gap-4 lg:grid-cols-2">
 <ChartBox title="Top clients by sales"><MoneyBars items={d.clients} horizontal/><p className="mt-2 text-xs text-fg-muted">Top: {names(d.highlights.topClients)} · Lowest: {names(d.highlights.lowestClients)}</p></ChartBox>
 <ChartBox title="Products & services by quantity"><MoneyBars items={d.productsByQuantity} dataKey="quantity" horizontal/><p className="mt-2 text-xs text-fg-muted">Most availed: {names(d.highlights.mostAvailed)} · Least availed: {names(d.highlights.leastAvailed)}</p></ChartBox>
 </div>
 <ChartBox title="Products & services by sales value"><MoneyBars items={d.productsBySales} horizontal/>{d.missingItemPrices>0&&<p className="mt-2 text-xs text-warning-ink">{d.missingItemPrices} older line items have no saved price; those amounts cannot be allocated.</p>}</ChartBox>
 </div>;
}
function MonthView({d,open,onDetails}) {
 const m=d.month,c=m.counts,a=m.amounts;
 const donut=[{name:'Upcoming',value:c.upcoming,color:'var(--chart-1)'},{name:'Past Due',value:c.overdue,color:'var(--chart-negative)'},{name:'Paid',value:c.paid,color:'var(--chart-positive)'}];
 const go=(type)=>onDetails({
   title:type==='paid'?'Paid invoices':type==='overdue'?'Past due invoices':'Upcoming invoices',
   records:m.lists[type],
 });
 return <div className="space-y-4">
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
 <Tile title="Collection Rate" value={`${asNumber(d.kpis.collectionRate)}%`} subtitle="Recorded payments ÷ billed amount"/>
 <Tile title="Upcoming Invoices" value={asNumber(c.upcoming)} subtitle={currency(a.upcoming)+' outstanding'} onClick={()=>go('upcoming')}/>
 <Tile title="Past Due Invoices" value={asNumber(c.overdue)} subtitle={currency(a.overdue)+' outstanding'} tone="danger" onClick={()=>go('overdue')}/>
 <Tile title="Paid Invoices" value={asNumber(c.paid)} subtitle={currency(a.paid)+' collected'} tone="success" onClick={()=>go('paid')}/>
 </div>
 <div className="grid gap-4 lg:grid-cols-2">
 <ChartBox title="Invoice status breakdown" description="Current payment status of invoices issued in the selected period.">
 <div className="h-[260px]" role="img" aria-label="Invoice status donut"><ResponsiveContainer><PieChart><Pie data={donut.filter(x=>x.value>0)} dataKey="value" nameKey="name" innerRadius={62} outerRadius={90} paddingAngle={2} onClick={e=>go(String(e.name)==='Paid'?'paid':String(e.name)==='Past Due'?'overdue':'upcoming')}>{donut.filter(x=>x.value>0).map(x=><Cell key={x.name} fill={x.color}/>)}</Pie><DashboardTooltip/><Legend/></PieChart></ResponsiveContainer></div>
 <div className="flex flex-wrap gap-2">{donut.map(x=><button key={x.name} type="button" onClick={()=>go(x.name==='Paid'?'paid':x.name==='Past Due'?'overdue':'upcoming')} className="btn btn-secondary btn-sm">{x.name}: {x.value}</button>)}</div></ChartBox>
 <ChartBox title="Past due aging" description="Unpaid invoices, grouped by days overdue"><MoneyBars items={m.aging.map(x=>({...x,label:x.label,value:x.count}))} formatter={asNumber} integer/></ChartBox>
 </div>
 <div className="grid gap-4 lg:grid-cols-2">
 <ChartBox title={`Upcoming invoices · ${c.upcoming}`}><List rows={m.lists.upcoming} onOpen={x=>open({q:x.invoice_no})}/></ChartBox>
 <ChartBox title={`Past due invoices · ${c.overdue}`}><List rows={m.lists.overdue} onOpen={x=>open({q:x.invoice_no})}/></ChartBox>
 </div>
 <ChartBox title={`Paid invoices · ${c.paid}`} description="Based on current payment status of invoices issued this month; payment dates are not stored."><List rows={m.lists.paid} onOpen={x=>open({q:x.invoice_no})}/></ChartBox>
 </div>;
}
function QuarterView({d,open}) {
 const q=d.quarter,delta=d.kpis.quarterChangePercent;
 return <div className="space-y-4">
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
 <Tile title="Quarterly Sales" value={currency(d.kpis.totalSales)}/>
 <Tile title="vs Previous Quarter" value={delta==null?'No prior sales':`${delta>=0?'+':''}${asNumber(delta)}%`} subtitle={`Previous: ${currency(d.kpis.previousQuarter)}`} tone={delta!=null&&delta<0?'danger':'success'}/>
 <Tile title="Collected" value={currency(d.kpis.collected)} subtitle={`${asNumber(d.kpis.collectionRate)}% of billed`}/>
 <Tile title="Delivered" value={asNumber(q.delivery.delivered)} subtitle={`${q.delivery.pending} pending deliveries`}/>
 </div>
 <div className="grid gap-4 lg:grid-cols-2">
 <ChartBox title="Monthly sales this quarter"><AdaptiveBarChart data={d.monthly} ariaLabel="Monthly sales bars with best month highlighted" formatter={currency} series={[{key:'value',name:'Sales',color:m=>d.highlights.bestMonths.some(best=>best.key===m.key)?'var(--chart-positive)':'var(--chart-1)'}]}/><p className="mt-2 text-xs text-success-ink">Best: {names(d.highlights.bestMonths)}</p></ChartBox>
 <ChartBox title="Billed vs Collected"><AdaptiveBarChart data={d.monthly} ariaLabel="Monthly billed and collected comparison" formatter={currency} legend series={[{key:'value',name:'Billed',fill:'var(--chart-1)'},{key:'collected',name:'Collected',fill:'var(--chart-positive)'}]}/></ChartBox>
 <ChartBox title="Top 5 clients"><MoneyBars items={d.clients} horizontal max={5}/></ChartBox>
 <ChartBox title="Top products & services"><MoneyBars items={d.productsBySales} horizontal max={5}/></ChartBox>
 <ChartBox title="Invoice status mix"><div className="h-[230px]" role="img" aria-label="Quarterly paid unpaid and overdue invoice donut">
 <ResponsiveContainer><PieChart><Pie data={Object.entries(q.status).filter(([,value])=>value>0).map(([name,value])=>({name:name==='unpaid'?'Upcoming':name==='overdue'?'Past Due':'Paid',value}))} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78}>
 {Object.entries(q.status).filter(([,value])=>value>0).map(([name])=><Cell key={name} fill={name==='paid'?'var(--chart-positive)':name==='overdue'?'var(--chart-negative)':'var(--chart-1)'}/>)}
 </Pie><DashboardTooltip/><Legend/></PieChart></ResponsiveContainer></div>
 <div className="mt-2 flex flex-wrap gap-2">{Object.entries(q.status).map(([key,n])=><span key={key} className="rounded-lg bg-surface-2 px-3 py-1.5 text-xs capitalize text-fg-muted" >{key==='unpaid'?'Upcoming':key==='overdue'?'Past Due':'Paid'}: {n}</span>)}</div></ChartBox>
 <ChartBox title="Delivery progress"><div className="grid grid-cols-2 gap-3"><Tile title="Delivered" value={q.delivery.delivered} tone="success" onClick={()=>open({dateFrom:d.period.from,dateTo:d.period.to,deliveryStatus:'Delivered'})}/><Tile title="Pending" value={q.delivery.pending} onClick={()=>open({dateFrom:d.period.from,dateTo:d.period.to,deliveryStatus:'Pending'})}/></div></ChartBox>
 </div>
 </div>;
}
function Loading(){return <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard"><div className="grid gap-3 sm:grid-cols-3">{[0,1,2].map(n=><Skeleton key={n} className="h-28"/>)}</div><Skeleton className="h-[315px]"/><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-80"/><Skeleton className="h-80"/></div></div>;}
export default function Dashboard(){
 const [search,setSearch]=useSearchParams();const navigate=useNavigate();
 const selected=VALID.includes(search.get('range'))?search.get('range'):'month';
 const [d,setD]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [details,setDetails]=useState(null);
 const [refresh,setRefresh]=useState(0);
 const [filterDefs,setFilterDefs]=useState(defaultFilters),[opts,setOpts]=useState({clients:[],products:[]});
 const [settingsLoaded,setSettingsLoaded]=useState(false);
 const current=today(),bounds=dashboardBounds(selected,current);
 const enabled=filterDefs.filter(f=>f.enabled&&f.key!=='dateRange');
 const active=Object.fromEntries(enabled.map(f=>[f.key,search.get(f.key)||'']).filter(([,v])=>v));
 const activeKey=qs(active);
 useEffect(()=>{let live=true;Promise.all([api('/api/dashboard-filters'),api('/api/filters/clients'),api('/api/filters/products')]).then(([settings,clients,products])=>{if(live){setFilterDefs(settings.filters);setOpts({clients,products});}}).catch(()=>{}).finally(()=>{if(live)setSettingsLoaded(true)});return()=>{live=false}},[refresh]);
 useEffect(()=>{
   let live=true;setLoading(true);setD(null);
   api(`/api/dashboard/period-report?${qs({range:selected,...active})}`)
     .then(r=>{if(live){setD(r);setError('');}})
     .catch(e=>{if(live)setError(e.message);})
     .finally(()=>{if(live)setLoading(false);});
   return ()=>{live=false;};
 },[selected,refresh,current,activeKey,settingsLoaded]);
 const choose=(key,value)=>{setDetails(null);const next=new URLSearchParams(search);if(key==='dateRange'){next.set('range',value);}else if(value){next.set(key,value);}else{next.delete(key);}setSearch(next,{replace:true});};
 const open=(filters={})=>navigate(`/invoices?${qs(filters)}`);
 return <div className="space-y-5">
 <PageHeader title="Dashboard" description="Invoice and sales performance" actions={<button type="button" className="btn btn-secondary" disabled={loading} onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={15} className={loading?'animate-spin':''}/>Refresh</button>}/>
 <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Dashboard filters">
 <CalendarDays size={18} className="text-fg-muted" aria-hidden="true"/>
 {filterDefs.filter(f=>f.enabled).map(def=><DashboardFilter key={def.key} def={def} value={def.key==='dateRange'?selected:(search.get(def.key)||'')} onChange={value=>choose(def.key,value)} opts={opts} bounds={bounds}/>)}
 </div>
 {error&&<div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-ink">{error}</div>}
 {loading?<Loading/>:!d?<Empty label="Could not load dashboard"/>:d.kpis.invoiceCount===0?<div className="card card-pad"><Empty label="No invoices in this period"/></div>:
 selected==='month'?<MonthView key="month" d={d} open={open} onDetails={setDetails}/>:
 selected==='quarter'?<QuarterView key="quarter" d={d} open={open}/>:
 <YearView key="year" d={d} open={open}/>}
 {d?.missingDelivery?.length>0&&<div role="status" className="rounded-lg border border-line bg-surface-2 p-3 text-sm text-fg-muted"><strong className="text-warning-ink">{d.missingDelivery.length} existing invoice(s) need delivery date review.</strong> Missing dates are not invented. Unpaid records without a confirmed due date are excluded from the three status groups, but remain in financial totals. <button type="button" className="font-medium text-brand-ink underline" onClick={()=>setDetails({title:"Invoices needing delivery date review",records:d.missingDelivery})}>Review invoices</button></div>}
 {details&&<Modal title={details.title} description="Invoices in the selected period" width="max-w-3xl" onClose={()=>setDetails(null)} footer={<button type="button" className="btn btn-secondary" onClick={()=>setDetails(null)}>Close</button>}>
 <List rows={details.records} onOpen={row=>open({q:row.invoice_no})}/>
 </Modal>}
 </div>;
}
