import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const editorialCard = "min-w-0 rounded-2xl border border-border bg-surface shadow-sm";
export const editorialButton = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-foreground hover:bg-page-muted focus-visible:outline-2 focus-visible:outline-brand";
export const editorialPrimary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-inverse hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2";
export const editorialInput = "min-h-10 min-w-0 rounded-lg border border-border bg-page px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none";
const fmt = new Intl.NumberFormat("es-ES");
export function Metric({ label, count, icon, tone = "" }: { label: string; count: number | null; icon: ReactNode; tone?: string }) {
  return <article className={editorialCard + " flex items-center justify-between gap-2 px-4 py-3"}>
    <div><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className={"mt-1 text-2xl font-bold tabular-nums " + tone}>{count === null ? "—" : fmt.format(count)}</p></div>
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-page-muted text-brand">{icon}</span>
  </article>;
}
export function EditorialPagination({ total, size, page, pages, href }: { total: number; size: number; page: number; pages: number; href: (page: number) => string }) {
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a,b) => a-b);
  return <nav aria-label="Paginación del listado" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
    <p className="text-xs text-muted-foreground">Mostrando {total ? (page - 1) * size + 1 : 0}–{Math.min(page * size, total)} de {fmt.format(total)}</p>
    <div className="flex flex-wrap items-center gap-1">
      {page > 1 ? <Link prefetch={false} aria-label="Página anterior" href={href(page-1)} className={editorialButton + " px-2"}><ChevronLeft size={16} aria-hidden="true" /></Link> : <span aria-label="Página anterior no disponible" className="px-2 text-muted-foreground opacity-50"><ChevronLeft size={16} aria-hidden="true" /></span>}
      {numbers.map((n, i) => <span className="inline-flex items-center gap-1" key={n}>{i > 0 && n > numbers[i-1]+1 && <span className="text-xs text-muted-foreground">…</span>}
        <Link prefetch={false} href={href(n)} aria-label={"Página " + n} aria-current={page === n ? "page" : undefined} className={"flex min-h-10 min-w-10 items-center justify-center rounded-lg border px-2 text-xs font-semibold " + (page===n ? "border-brand bg-brand text-inverse" : "border-border bg-surface hover:bg-page-muted")}>{n}</Link>
      </span>)}
      {page < pages ? <Link prefetch={false} aria-label="Página siguiente" href={href(page+1)} className={editorialButton + " px-2"}><ChevronRight size={16} aria-hidden="true" /></Link> : <span aria-label="Página siguiente no disponible" className="px-2 text-muted-foreground opacity-50"><ChevronRight size={16} aria-hidden="true" /></span>}
    </div>
  </nav>;
}

export function EditorialTabs({ items, selected, href, label }: {items: readonly (readonly [string,string])[]; selected: string; href: (key:string)=>string; label: string}) {
  return <nav aria-label={label} className="flex flex-wrap gap-2">{items.map(([key,text])=><Link key={key} prefetch={false} href={href(key)} aria-current={selected===key ? "page" : undefined} className={"rounded-lg border px-3 py-2 text-xs font-semibold " + (selected===key ? "border-brand/40 bg-brand/10 text-brand" : "border-border text-muted-foreground hover:text-foreground")}>{text}</Link>)}</nav>;
}
