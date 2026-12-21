"use client";

import { startTransition, useRef, useState, type ReactNode } from "react";
import { Activity, Database, Mail, Cpu, RefreshCw } from "lucide-react";
import { checkAdminServiceHealth } from "@/app/admin/service-health-actions";
import {
  probeHttp, type CleanupCounts, type HttpProbe, type ServiceHealthResult,
} from "@/lib/admin/service-health-contract";

type Snapshot = {
  result: Extract<ServiceHealthResult, { status: "ready" }>;
  web: HttpProbe;
  checkedAt: string;
};
const tiles = [
  ["Aplicación web", "Disponibilidad y latencia"],
  ["Supabase", "Auth, datos y almacenamiento"],
  ["Resend", "Entrega y errores"],
  ["Workers internos", "Colas y ejecución"],
] as const;
const format = new Intl.NumberFormat("es-ES");
const dateFormat = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium", timeStyle: "medium", timeZone: "Europe/Madrid",
});
const tile = "min-w-0 rounded-xl border border-border bg-page-muted/45 p-4";
const value = (n: number | null | undefined) => n == null ? "—" : format.format(n);
const sum = (a: number, b: number) => Number.isSafeInteger(a + b) ? value(a + b) : "—";
const cron = (v: boolean | null | undefined) => v == null ? "Sin medición" : v ? "Habilitada" : "Desactivada";

function Line({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex items-start justify-between gap-2 py-1.5 text-xs"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium tabular-nums text-foreground">{children}</dd></div>;
}
function Probe({ probe }: { probe: HttpProbe | undefined }) {
  if (!probe) return <p className="text-xs text-muted-foreground">Sin comprobar</p>;
  return <><p className={`text-sm font-semibold ${probe.status === "ok" ? "text-secondary-hover" : "text-warning"}`}>{probe.status === "ok" ? "Respuesta comprobada" : probe.status === "unexpected" ? "Respuesta inesperada" : "No se pudo comprobar"}</p><dl className="mt-1"><Line label="HTTP">{probe.code ?? "—"}</Line><Line label="Hasta cabeceras">{probe.ms == null ? "—" : `${value(probe.ms)} ms`}</Line></dl></>;
}
function Cleanup({ label, counts }: {label: string; counts?: CleanupCounts}) {
  return <div className="rounded-lg border border-border p-3">
    <h4 className="font-semibold text-sm">{label}</h4>
    <dl className="mt-1">
      <Line label="Total">{value(counts?.total)}</Line><Line label="Pendientes">{value(counts?.pending)}</Line>
      <Line label="Procesando">{value(counts?.processing)}</Line><Line label="Completadas">{value(counts?.completed)}</Line>
      <Line label="Fallidas">{value(counts?.failed)}</Line><Line label="Otros estados">{value(counts?.other)}</Line>
    </dl>
  </div>;
}

export function AdminServiceHealthPanel({ enabled }: { enabled: boolean }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);

  function check() {
    if (!enabled || lock.current) return;
    lock.current = true;
    setPending(true);
    setFailed(false);
    setSnapshot(null);
    startTransition(async () => {
      try {
        const result = await checkAdminServiceHealth();
        if (result.status !== "ready") { setFailed(true); return; }
        // Public GET, no document navigation or collector mount. Only on operator click.
        const web = await probeHttp("/", "text/html");
        setSnapshot({ result, web, checkedAt: new Date().toISOString() });
      } catch {
        setFailed(true);
      } finally {
        lock.current = false;
        setPending(false);
      }
    });
  }

  const sectionClass = "min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-sm scroll-mt-24";
  if (!enabled) return <section id="servicios" className={sectionClass}>
    <h2 className="font-serif text-xl font-semibold text-foreground">Estado de los servicios</h2>
    <p className="mt-1 text-xs text-muted-foreground">Pendiente de integrar una fuente de comprobaciones técnicas.</p>
    <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {tiles.map(([name, description]) => <div key={name} className="rounded-xl border border-border bg-page-muted p-3"><p className="text-sm font-semibold text-foreground">{name}</p><p className="mt-1 text-xs text-muted-foreground">{description}</p><p className="mt-2 text-xs font-medium text-muted-foreground">Sin monitorización</p></div>)}
    </div>
  </section>;

  const result = snapshot?.result;
  const data = result?.data;
  const n = data?.notifications;
  return <section id="servicios" className={sectionClass} aria-busy={pending}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-serif text-xl font-semibold text-foreground">Estado de los servicios</h2><p className="mt-1 text-xs text-muted-foreground">Comprobación puntual · TEST · sin sondeo periódico</p></div>
      <button type="button" onClick={check} disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-page-muted disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand">
        <RefreshCw size={16} aria-hidden="true"/>{pending ? "Comprobando…" : "Comprobar servicios"}
      </button>
    </header>
    <p role="status" className="mt-3 text-xs text-muted-foreground">{pending ? "Consultando servicios sin ejecutar tareas." : failed ? "No se pudo completar la comprobación autorizada. Revisa la sesión y la conexión." : snapshot ? `Última comprobación en esta vista: ${dateFormat.format(new Date(snapshot.checkedAt))} · Europe/Madrid` : "Pulsa Comprobar servicios para obtener una lectura actual."}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <article className={tile}>
        <h3 className="flex items-center gap-2 font-semibold text-sm"><Activity size={17} className="text-brand" aria-hidden="true"/> Aplicación web</h3>
        <p className="my-2 text-xs text-muted-foreground">Inicio público / · HTTP</p>
        <Probe probe={snapshot?.web}/>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">No mide disponibilidad continua ni tiempo de renderizado.</p>
      </article>
      <article className={tile}>
        <h3 className="flex items-center gap-2 font-semibold text-sm"><Database size={17} className="text-brand" aria-hidden="true"/> Supabase</h3>
        <dl className="my-2">
          <Line label="Auth (sesión)">{result ? `${value(result.authMs)} ms · OK` : "—"}</Line>
          <Line label="RPC de datos">{result ? data ? `${value(result.databaseMs)} ms · OK` : "No disponible" : "—"}</Line>
        </dl>
        <p className="border-t border-border pt-2 mb-2 text-xs font-medium">Storage · logotipo público</p>
        <Probe probe={result?.storage}/>
      </article>
      <article className={tile}>
        <h3 className="flex items-center gap-2 font-semibold text-sm"><Mail size={17} className="text-brand" aria-hidden="true"/> Resend</h3>
        <p className="mt-2 text-xs font-semibold text-muted-foreground">Entrega directa: sin medición</p>
        <p className="mt-2 text-xs text-muted-foreground">No se envían correos ni se consulta la API con claves de envío.</p>
        <a href="https://resend.com/emails" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block rounded-lg text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">Consultar historial en Resend</a>
      </article>
      <article className={tile}>
        <h3 className="flex items-center gap-2 font-semibold text-sm"><Cpu size={17} className="text-brand" aria-hidden="true"/> Workers internos</h3>
        <dl className="my-2">
          <Line label="Cron comentarios">{cron(data?.commentCronActive)}</Line>
          <Line label="Cron recetas">{cron(data?.recipeCronActive)}</Line>
          <Line label="Scheduler HTTP">Sin monitorización</Line>
          <Line label="Limpieza pendiente">{data ? sum(data.commentCleanup.pending, data.recipeCleanup.pending) : "—"}</Line>
          <Line label="Limpieza fallida">{data ? sum(data.commentCleanup.failed, data.recipeCleanup.failed) : "—"}</Line>
        </dl>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">Configuración Cron, no ejecución confirmada. No se activa ningún proceso.</p>
      </article>
    </div>
    <details className="mt-4 rounded-xl border border-border p-3">
      <summary className="cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand">Colas internas y notificaciones</summary>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <Cleanup label="Limpieza de comentarios" counts={data?.commentCleanup}/>
        <Cleanup label="Limpieza de recetas" counts={data?.recipeCleanup}/>
        <div className="rounded-lg border border-border p-3">
          <h4 className="text-sm font-semibold">Notificaciones (outbox)</h4>
          <dl className="mt-1">
            <Line label="Total">{value(n?.total)}</Line><Line label="Pendientes">{value(n?.pending)}</Line>
            <Line label="Procesando">{value(n?.processing)}</Line><Line label="Marcadas sent">{value(n?.sent)}</Line>
            <Line label="Fallidas">{value(n?.failed)}</Line><Line label="Otros estados">{value(n?.other)}</Line>
            <Line label="Registro de cutover">{data ? data.notificationCutoverRecorded ? "Presente" : "Sin registro" : "—"}</Line>
          </dl>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">Estados registrados en la cola local; no prueban entrega final ni que un worker esté activo.</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Las cifras son registros conservados. Otros estados incluye cualquier estado distinto de los explícitos. Una raya no significa cero.</p>
    </details>
  </section>;
}
