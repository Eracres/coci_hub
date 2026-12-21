import Link from "next/link";
import type { TrafficDays } from "@/lib/analytics/traffic-contract";
import type { AuditResult } from "@/services/admin/admin-audit-service";

const format = new Intl.NumberFormat("es-ES");
const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "medium", timeZone: "Europe/Madrid" });
const day = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });
const labelDay = (value: string) => day.format(new Date(value + "T00:00:00Z"));
const labels = {
  hidden: "Comentario ocultado",
  restored: "Comentario restaurado",
  deleted: "Comentario eliminado",
  image_reopened: "Tarea de imágenes de comentarios reabierta",
};
const card = "mb-4 min-w-0 scroll-mt-24 rounded-2xl border border-border bg-surface p-5 shadow-sm";
const value = (n: number | null) => n === null ? "—" : format.format(n);

export function AdminAuditPanel({ result, days }: { result: AuditResult; days: TrafficDays }) {
  if (result.status === "disabled") return null;
  const data = result.status === "ready" ? result.data : null;
  const recorded = data ? data.hidden + data.restored + data.deleted + data.imageReopened : null;
  return (
    <section id="auditoria" className={card}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-semibold text-foreground">Auditoría administrativa</h2>
          <p className="mt-1 text-xs text-muted-foreground">Historial parcial de eventos registrados · Europe/Madrid</p>
        </div>
        <span className="rounded-md border border-border bg-page-muted px-2 py-1 text-xs text-muted-foreground">{data ? "TEST · lectura" : "No disponible"}</span>
      </header>
      <nav aria-label="Periodo de auditoría" className="mt-4 flex flex-wrap gap-2">
        {([7, 30, 90] as const).map((range) => (
          <Link key={range} prefetch={false} aria-current={range === days ? "true" : undefined} href={`/admin?trafficDays=${range}#auditoria`} className={`inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-brand ${range === days ? "border-brand/40 bg-brand/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{range} días</Link>
        ))}
      </nav>
      {data && <p className="mt-2 text-xs text-muted-foreground">{labelDay(data.start)} – {labelDay(data.today)} · Hoy parcial</p>}
      {!data && <p className="mt-3 text-sm text-muted-foreground">No se pudo consultar la auditoría. Una raya no significa cero.</p>}
      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-border bg-page-muted p-4">
          <h3 className="font-serif text-base font-semibold text-foreground">Moderación de comentarios</h3>
          <dl className="mt-3 grid grid-cols-3 gap-3">
            {([["Ocultados", data?.hidden], ["Restaurados", data?.restored], ["Eliminados", data?.deleted]] as const).map(([label, n]) => (
              <div key={label} className="min-w-0"><dt className="break-words text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-bold tabular-nums text-foreground">{value(n ?? null)}</dd></div>
            ))}
          </dl>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
            <div><h3 className="text-sm font-semibold text-foreground">Operaciones internas</h3><p className="mt-1 text-xs text-muted-foreground">Reaperturas de tareas de imágenes de comentarios</p></div>
            <p className="text-2xl font-bold tabular-nums text-foreground">{value(data?.imageReopened ?? null)}</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-page-muted p-4">
          <h3 className="font-serif text-base font-semibold text-foreground">Catálogo</h3>
          <p className="mt-3 text-2xl font-bold tabular-nums text-foreground">{value(data?.catalogReviewsRetained ?? null)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Sugerencias conservadas con fecha de revisión en el periodo.</p>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Estado de registros actuales, no un historial de cada decisión. No se incorpora a la cronología.</p>
        </div>
      </div>
      <div className="mt-4 border-t border-border pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif text-base font-semibold text-foreground">Eventos registrados</h3>
          {data && <p className="text-xs text-muted-foreground">{format.format(data.events.length)} de {value(recorded)} · más recientes primero</p>}
        </div>
        {data && data.events.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No hay eventos registrados en este periodo.</p>}
        {data && data.events.length > 0 && (
          <ol className="mt-2 divide-y divide-border">
            {data.events.map((row, i) => <li key={`${row.kind}-${row.occurredAt}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
              <div><p className="text-sm font-semibold text-foreground">{labels[row.kind]}</p><p className="text-xs text-muted-foreground">{row.kind === "image_reopened" ? "Operación interna" : "Moderación"}</p></div>
              <time dateTime={row.occurredAt} className="text-xs tabular-nums text-muted-foreground">{date.format(new Date(row.occurredAt))}</time>
            </li>)}
          </ol>
        )}
      </div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">Solo fuentes conservadas y verificadas; no incluye todas las actuaciones de administración. No se muestran identidades, contenidos ni rutas de almacenamiento. Sin sondeo periódico.</p>
    </section>
  );
}
