import Link from "next/link";
import type { TrafficDays } from "@/lib/analytics/traffic-contract";
import type { CommunityResult } from "@/services/admin/admin-community-service";

const format = new Intl.NumberFormat("es-ES");
const dayFormat = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });
const labelDay = (value: string) => dayFormat.format(new Date(value + "T00:00:00Z"));
const card = "min-w-0 scroll-mt-24 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-2 xl:col-span-1";
const value = (count: number | null) => count === null ? "—" : format.format(count);

export function AdminCommunityPanel({ result, days, profileCount }: { result: CommunityResult; days: TrafficDays; profileCount: number | null }) {
  const ready = result.status === "ready" ? result.data : null;
  if (result.status === "disabled") return (
    <section id="comunidad" className={card}>
      <h2 className="font-serif text-xl font-semibold text-foreground">Comunidad</h2>
      <p className="mt-1 text-xs text-muted-foreground">Perfiles registrados en CociHub</p>
      <p className="mt-5 text-3xl font-bold tracking-tight text-foreground tabular-nums">{value(profileCount)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{profileCount === null ? "Dato no disponible" : "Recuento de perfiles visible para la sesión administrativa"}</p>
      <div className="mt-5 space-y-3 border-t border-border pt-4 text-sm text-muted-foreground">
        <div className="flex justify-between gap-3"><span>Usuarios activos</span><span>Sin medición</span></div>
        <div className="flex justify-between gap-3"><span>Registros por periodo</span><span>Sin medición</span></div>
        <div className="flex justify-between gap-3"><span>Interacciones por periodo</span><span>Sin medición</span></div>
      </div>
    </section>
  );
  const stats = [
    { label: "Perfiles registrados", count: ready?.profilesTotal ?? profileCount, hint: ready ? `${format.format(ready.profilesCommunity)} con rol de usuario` : "Recuento general" },
    { label: "Nuevos perfiles", count: ready?.newProfilesCommunity ?? null, hint: "Rol de usuario" },
    { label: "Con aportaciones", count: ready?.participatingProfiles ?? null, hint: "Perfiles distintos" },
    { label: "Interacciones", count: ready?.interactionsRetained ?? null, hint: "Comentarios y valoraciones" },
  ];
  const participation = [
    { label: "Comentarios conservados", count: ready?.commentsRetained ?? null, hint: ready === null ? null : `${format.format(ready.commentsHidden)} ocultos incluidos` },
    { label: "Valoraciones conservadas", count: ready?.ratingsRetained ?? null, hint: null },
    { label: "Recetas creadas", count: ready?.recipesCreated ?? null, hint: "Cualquier estado" },
    { label: "Favoritos", count: null, hint: "Sin medición" },
  ];
  return (
    <section id="comunidad" className={card}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-serif text-xl font-semibold text-foreground">Comunidad</h2><p className="mt-1 text-xs text-muted-foreground">Participación de los perfiles con rol de usuario</p></div>
        <span className="rounded-md border border-border bg-page-muted px-2 py-1 text-xs text-muted-foreground">{ready ? "TEST · medición" : "No disponible"}</span>
      </header>
      <nav aria-label="Periodo de comunidad" className="mt-4 flex flex-wrap gap-2">
        {([7, 30, 90] as const).map((range) => <Link key={range} prefetch={false} aria-current={range === days ? "true" : undefined} href={`/admin?trafficDays=${range}#comunidad`} className={`inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-brand ${range === days ? "border-brand/40 bg-brand/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{range} días</Link>)}
      </nav>
      {ready && <p className="mt-2 text-xs text-muted-foreground">{labelDay(ready.start)} – {labelDay(ready.today)} · Hoy parcial</p>}
      {!ready && <p className="mt-3 text-xs text-muted-foreground">No se pudieron consultar las estadísticas. Una raya no significa cero.</p>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {stats.map((stat) => <div key={stat.label} className="min-w-0 rounded-xl border border-border bg-page-muted p-3"><p className="text-xs font-medium text-muted-foreground">{stat.label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{value(stat.count)}</p><p className="mt-1 text-[11px] leading-4 text-muted-foreground">{stat.hint}</p></div>)}
      </div>
      <div className="mt-4 border-t border-border pt-3">
        <h3 className="font-serif text-base font-semibold text-foreground">Participación</h3>
        <dl className="mt-2 divide-y divide-border">
          {participation.map((item) => <div key={item.label} className="flex items-start justify-between gap-2 py-2"><dt className="text-xs text-muted-foreground">{item.label}{item.hint && <span className="block text-[11px]">{item.hint}</span>}</dt><dd className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{value(item.count)}</dd></div>)}
        </dl>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Periodo compartido con tráfico (Europe/Madrid). Aportaciones originales aún conservadas; no incluye ediciones, eliminaciones ni sesiones de usuarios.</p>
    </section>
  );
}
