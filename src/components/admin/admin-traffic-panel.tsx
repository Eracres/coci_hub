import Link from "next/link";
import {Activity} from "lucide-react";
import type {TrafficDays,TrafficSource} from "@/lib/analytics/traffic-contract";
import type {AdminTrafficData,TrafficResult} from "@/services/admin/admin-traffic-service";

const format=new Intl.NumberFormat("es-ES");
const shortDate=new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"short",timeZone:"UTC"});
const date=(v:string)=>shortDate.format(new Date(v+"T00:00:00Z"));
const labels:Record<TrafficSource,string>={direct_unknown:"Directo / desconocido",internal:"Navegación interna",search:"Buscadores",social:"Redes y mensajería",referral:"Referencias externas"};
const card="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-sm";
function TrafficChart({data}:{data:AdminTrafficData}){
 const w=680,h=200,l=50,r=14,t=14,b=34;
 const max=Math.ceil(Math.max(4,...data.series.flatMap(p=>[p.views??0,p.previousViews??0]))/4)*4;
 const x=(i:number)=>l+i*(w-l-r)/Math.max(1,data.series.length-1);
 const y=(n:number)=>t+(h-t-b)*(1-n/max);
 function lines(previous:boolean){
  const paths:string[]=[];let current:string[]=[];
  data.series.forEach((p,i)=>{const v=previous?p.previousViews:p.views;if(v===null){if(current.length)paths.push(current.join(" "));current=[];}else current.push(x(i)+","+y(v));});
  if(current.length)paths.push(current.join(" "));
  return paths;
 }
 const tickIndices=[...new Set([0,Math.floor((data.days-1)/2),data.days-1])];
 return <><svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Páginas vistas registradas por día; tabla de datos disponible debajo" className="h-auto w-full max-h-64 text-muted-foreground" fontSize="11">
   {[0,1,2,3,4].map(i=>{const n=Math.round(max*(4-i)/4),py=t+i*(h-t-b)/4;return <g key={i}><line x1={l} x2={w-r} y1={py} y2={py} stroke="currentColor" strokeOpacity=".18"/><text x={l-8} y={py+4} textAnchor="end" fill="currentColor">{format.format(n)}</text></g>;})}
   {tickIndices.map(i=><text key={i} x={x(i)} y={h-10} textAnchor={i===0?"start":i===data.days-1?"end":"middle"} fill="currentColor">{date(data.series[i].day)}</text>)}
   {lines(true).map((points,i)=><polyline key={"prev"+i} points={points} fill="none" stroke="#829477" strokeWidth="2" strokeDasharray="5 5"/>)}
   {lines(false).map((points,i)=><polyline key={"now"+i} points={points} fill="none" stroke="#d36749" strokeWidth="2.5" strokeLinejoin="round"/>)}
   {data.series.map((p,i)=><g key={p.day}>{p.previousViews!==null&&<circle cx={x(i)} cy={y(p.previousViews)} r="2.4" fill="#829477"><title>{`${date(p.previousDay)}: ${format.format(p.previousViews)} registradas (periodo anterior)`}</title></circle>}{p.views!==null&&<circle cx={x(i)} cy={y(p.views)} r="2.8" fill="#d36749"><title>{`${date(p.day)}: ${format.format(p.views)} registradas`}</title></circle>}</g>)}
 </svg><div className="flex flex-wrap gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#d36749]"/> Periodo seleccionado</span><span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#829477]"/> Periodo anterior</span></div>
 <details className="mt-4 text-xs text-muted-foreground"><summary className="cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-brand">Ver datos diarios</summary><div className="mt-3 max-h-64 overflow-auto"><table className="w-full text-left"><thead><tr><th className="py-2">Día</th><th>Registradas</th><th>Día anterior equivalente</th><th>Registradas</th></tr></thead><tbody className="divide-y divide-border">{data.series.map(p=><tr key={p.day}><td className="py-2">{date(p.day)}</td><td>{p.views===null?"—":format.format(p.views)}</td><td>{date(p.previousDay)}</td><td>{p.previousViews===null?"—":format.format(p.previousViews)}</td></tr>)}</tbody></table></div></details></>;
}
export function AdminTrafficPanel({result,days}:{result:TrafficResult;days:TrafficDays}){
 const ready=result.status==="ready"?result.data:null;
 return <section id="analitica" className={card+" scroll-mt-24"}>
   <header className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-serif text-xl font-semibold text-foreground">Evolución del tráfico</h2><p className="mt-1 text-xs text-muted-foreground">Páginas públicas registradas · Europe/Madrid</p></div><span className="rounded-md border border-border bg-page-muted px-2 py-1 text-xs text-muted-foreground">{ready?"TEST · medición":result.status==="disabled"?"Sin medición":"No disponible"}</span></header>
   <nav aria-label="Periodo de tráfico" className="mt-4 flex flex-wrap gap-2">{([7,30,90] as const).map(n=><Link key={n} prefetch={false} aria-current={days===n?"page":undefined} href={`/admin?trafficDays=${n}#analitica`} className={"rounded-lg border px-3 py-2 text-xs font-semibold "+(days===n?"border-brand/40 bg-brand/10":"border-border hover:bg-page-muted")}>{n} días</Link>)}</nav>
   {!ready?<div className="mt-5 grid min-h-32 place-items-center rounded-xl border border-dashed border-border bg-page-muted/60 p-5 text-center"><div><Activity className="mx-auto mb-2 text-muted-foreground" size={26} aria-hidden="true"/><p className="font-semibold">{result.status==="disabled"?"Analítica TEST desactivada":"No se pudo consultar la analítica"}</p><p className="mt-1 text-xs text-muted-foreground">{result.status==="disabled"?"Habilita la medición local con la configuración aprobada.":"Comprueba la conexión y la migración de TEST."}</p></div></div>:
     <><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
       <div><p className="text-xs text-muted-foreground">Páginas vistas registradas</p><p className="mt-1 text-3xl font-bold tabular-nums">{format.format(ready.total)}</p><p className="text-xs text-muted-foreground">{ready.measuredDays}/{days} días con registros</p></div>
       <div><p className="text-xs text-muted-foreground">Hoy (parcial)</p><p className="mt-1 text-2xl font-semibold tabular-nums">{format.format(ready.todayViews)}</p></div>
       <div><p className="text-xs text-muted-foreground">Periodo anterior</p><p className="mt-1 text-2xl font-semibold tabular-nums">{ready.previousMeasuredDays?format.format(ready.previousTotal):"—"}</p><p className="text-xs text-muted-foreground">{ready.previousMeasuredDays}/{days} días con registros</p></div>
     </div>
     {ready.measuredDays||ready.previousMeasuredDays?<div className="mt-4"><TrafficChart data={ready}/></div>:<div className="mt-5 rounded-xl border border-dashed border-border bg-page-muted/60 p-5 text-center"><Activity size={25} className="mx-auto mb-2 text-muted-foreground"/><p className="font-semibold">Todavía no hay páginas vistas registradas</p><p className="mt-1 text-xs text-muted-foreground">Navega por el recetario público de TEST para comenzar la medición.</p></div>}
     {ready.capacityReached&&<p role="status" className="mt-3 text-xs font-semibold text-warning">Se alcanzó el límite diario de captura TEST. La cifra de hoy es parcial.</p>}
     <p className="mt-3 text-xs leading-5 text-muted-foreground">Una raya o hueco indica que no hay observaciones registradas; no acredita cero tráfico. Hoy es parcial. No se calcula una variación porcentual con cobertura incompleta.</p>
     <section className="mt-5 border-t border-border pt-4"><h3 className="font-serif text-lg font-semibold">Origen de las páginas vistas</h3>{ready.sources.length===0?<p className="mt-2 text-xs text-muted-foreground">Sin registros en el periodo.</p>:<div className="mt-3 space-y-3">{ready.sources.map(s=><div key={s.source}><div className="mb-1 flex justify-between gap-2 text-xs"><span>{labels[s.source]}</span><span className="tabular-nums">{format.format(s.views)} · {Math.round(s.views/ready.total*100)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-page-muted"><div className="h-full rounded-full bg-brand" style={{width:s.views/ready.total*100+"%"}}/></div></div>)}</div>}</section>
     <div className="mt-5 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">{([{heading:"Recetas más vistas",rows:ready.recipes,path:"/recipes/"},{heading:"Categorías más vistas",rows:ready.categories,path:"/categories/"}]).map(group=><section key={group.heading} className="min-w-0"><h3 className="font-serif text-base font-semibold">{group.heading}</h3>{group.rows.length===0?<p className="mt-2 text-xs text-muted-foreground">Sin registros.</p>:<ol className="mt-2 divide-y divide-border">{group.rows.map(row=><li key={row.id}><Link prefetch={false} href={group.path+encodeURIComponent(row.slug)} className="flex min-w-0 justify-between gap-2 py-2 text-sm"><span className="break-words">{row.title}</span><span className="shrink-0 font-semibold tabular-nums">{format.format(row.views)}</span></Link></li>)}</ol>}</section>)}</div>
     </>}
   <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">Visitantes únicos y miembros activos: sin medición. Los datos son observaciones recibidas, no personas ni visitas únicas.</div>
 </section>;
}
