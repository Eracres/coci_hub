import {AdminTrafficPanel} from "@/components/admin/admin-traffic-panel";
import {getAdminTrafficData} from "@/services/admin/admin-traffic-service";
import {parseTrafficDays} from "@/lib/analytics/traffic-contract";
import Link from "next/link";
import {
  ArrowRight, BookOpen, ChefHat, Clock3, FilePlus2,
  MessageCircle, Tags, Users,
} from "lucide-react";
import { getAdminDashboardData } from "@/services/admin/admin-dashboard-service";

const format = new Intl.NumberFormat("es-ES");
const dateFormat = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium", timeZone: "Europe/Madrid",
});
const statusLabels: Record<string, string> = {
  draft: "Borrador", published: "Publicada", pending_review: "En revisión", archived: "Archivada",
};
const value = (count: number | null) => count === null ? "—" : format.format(count);
const card = "min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-sm";
const anchor = "scroll-mt-24";

export default async function AdminPage({searchParams}:{searchParams:Promise<{trafficDays?:string|string[]}>}) {
  const data = await getAdminDashboardData();
  const days=parseTrafficDays((await searchParams).trafficDays);
  const traffic=await getAdminTrafficData(days);
  const states = [
    { label: "Publicadas", count: data.published, color: "bg-secondary" },
    { label: "Borradores", count: data.drafts, color: "bg-brand" },
    { label: "En revisión", count: data.review, color: "bg-[#b28a58]" },
    { label: "Archivadas", count: data.archived, color: "bg-muted-foreground" },
  ];
  const complete = states.every((item) => item.count !== null);
  const total = complete ? states.reduce((sum, item) => sum + (item.count ?? 0), 0) : null;
  const kpis = [
    { title: "Perfiles registrados", count: data.profiles, hint: "Perfiles, no usuarios activos", icon: Users, href: "#comunidad" },
    { title: "Recetas publicadas", count: data.published, hint: "Estado publicado", icon: ChefHat, href: "/admin/recipes" },
    { title: "Categorías", count: data.categories, hint: "Clasificación del contenido", icon: BookOpen, href: "/admin/categories" },
    { title: "Alimentos canónicos", count: data.catalogTotal, hint: "Catálogo completo", icon: Tags, href: "/admin/ingredients" },
  ];

  return (
    <main className="mx-auto max-w-[1680px] px-4 py-7 sm:px-7 lg:py-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Centro de control</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Tráfico, comunidad y operaciones de CociHub, en un solo lugar.</p>
        </div>
        <Link href="/admin/recipes/new" prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-inverse hover:bg-brand-hover"><FilePlus2 size={17} aria-hidden="true" /> Nueva receta</Link>
      </header>

      <section aria-label="Indicadores del contenido" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(({ title, count, hint, icon: Icon, href }) => (
          <Link href={href} prefetch={false} key={title} className={`${card} block p-4 transition hover:border-brand/50`}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-xs font-semibold leading-5 text-muted-foreground sm:text-sm">{title}</h2>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-page-muted text-brand"><Icon size={18} aria-hidden="true" /></span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-foreground tabular-nums">{value(count)}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{count === null ? "Dato no disponible" : hint}</p>
          </Link>
        ))}
      </section>

      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <AdminTrafficPanel result={traffic} days={days}/>

        <section className={card}>
          <h2 className="font-serif text-xl font-semibold text-foreground">Centro de moderación</h2>
          <p className="mt-1 text-xs text-muted-foreground">Trabajo editorial y catálogo</p>
          <div className="mt-3 divide-y divide-border">
            <Link href="/admin/recipes" prefetch={false} className="flex min-h-16 items-center gap-3 py-3 hover:text-brand">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-page-muted text-brand"><ChefHat size={20} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-foreground">Recetas por revisar</p><p className="text-xs text-muted-foreground">Pendientes de revisión</p></div>
              <span className="font-semibold text-foreground tabular-nums">{value(data.review)}</span><ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/admin/ingredients?status=pending" prefetch={false} className="flex min-h-16 items-center gap-3 py-3 hover:text-brand">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-page-muted text-brand"><Tags size={20} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-foreground">Alimentos por revisar</p><p className="text-xs text-muted-foreground">Revisión de alérgenos del catálogo</p></div>
              <span className="font-semibold text-foreground tabular-nums">{value(data.catalogPending)}</span><ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/admin/comments" prefetch={false} className="flex min-h-16 items-center gap-3 py-3 hover:text-brand">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-page-muted text-brand"><MessageCircle size={20} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-foreground">Comentarios</p><p className="text-xs text-muted-foreground">Abrir moderación</p></div><ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <section className={card}>
          <h2 className="font-serif text-xl font-semibold text-foreground">Estado del recetario</h2>
          <p className="mt-1 text-xs text-muted-foreground">{total === null ? "Distribución parcial" : `${format.format(total)} recetas por estado`}</p>
          <div className="mt-5 space-y-4">
            {states.map(({ label, count, color }) => (
              <div key={label}>
                <div className="mb-1.5 flex justify-between text-xs font-medium text-foreground"><span>{label}</span><span className="tabular-nums">{value(count)}</span></div>
                {total !== null && count !== null && <div className="h-2 overflow-hidden rounded-full bg-page-muted"><div className={`h-full rounded-full ${color}`} style={{ width: total > 0 ? `${count / total * 100}%` : "0%" }} /></div>}
              </div>
            ))}
          </div>
          <Link href="/admin/recipes" prefetch={false} className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">Gestionar recetas <ArrowRight size={14} aria-hidden="true" /></Link>
        </section>

        <section id="actividad" className={`${card} ${anchor}`}>
          <h2 className="font-serif text-xl font-semibold text-foreground">Actividad reciente</h2>
          <p className="mt-1 text-xs text-muted-foreground">Últimas cinco recetas actualizadas · no es un registro de auditoría</p>
          {data.recent === null ? <p className="mt-5 text-sm text-muted-foreground">No se pudo obtener esta información.</p> : data.recent.length === 0 ? <p className="mt-5 text-sm text-muted-foreground">Todavía no hay recetas.</p> : (
            <ul className="mt-3 divide-y divide-border">
              {data.recent.map((recipe) => (
                <li key={recipe.id} className="py-2.5">
                  <Link prefetch={false} href={`/admin/recipes/${encodeURIComponent(recipe.id)}/edit`} className="flex items-center gap-2.5 hover:text-brand">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-page-muted text-muted-foreground"><Clock3 size={15} aria-hidden="true" /></span>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{recipe.title}</p><p className="text-xs text-muted-foreground">{statusLabels[recipe.status] ?? recipe.status}</p></div>
                    <time dateTime={recipe.updated_at} className="shrink-0 text-[10px] text-muted-foreground">{dateFormat.format(new Date(recipe.updated_at))}</time>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="comunidad" className={`${card} ${anchor} lg:col-span-2 xl:col-span-1`}>
          <h2 className="font-serif text-xl font-semibold text-foreground">Comunidad</h2>
          <p className="mt-1 text-xs text-muted-foreground">Perfiles registrados en CociHub</p>
          <p className="mt-5 text-3xl font-bold tracking-tight text-foreground tabular-nums">{value(data.profiles)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{data.profiles === null ? "Dato no disponible" : "Recuento de perfiles visible para la sesión administrativa"}</p>
          <div className="mt-5 space-y-3 border-t border-border pt-4 text-sm text-muted-foreground">
            <div className="flex justify-between gap-3"><span>Usuarios activos</span><span>Sin medición</span></div>
            <div className="flex justify-between gap-3"><span>Registros por periodo</span><span>Sin medición</span></div>
            <div className="flex justify-between gap-3"><span>Interacciones por periodo</span><span>Sin medición</span></div>
          </div>
        </section>
      </div>

      <section id="servicios" className={`${card} ${anchor}`}>
        <h2 className="font-serif text-xl font-semibold text-foreground">Estado de los servicios</h2>
        <p className="mt-1 text-xs text-muted-foreground">Pendiente de integrar una fuente de comprobaciones técnicas.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[["Aplicación web", "Disponibilidad y latencia"], ["Supabase", "Auth, datos y almacenamiento"], ["Resend", "Entrega y errores"], ["Workers internos", "Colas y ejecución"]].map(([name, description]) => (
            <div key={name} className="rounded-xl border border-border bg-page-muted p-3"><p className="text-sm font-semibold text-foreground">{name}</p><p className="mt-1 text-xs text-muted-foreground">{description}</p><p className="mt-2 text-xs font-medium text-muted-foreground">Sin monitorización</p></div>
          ))}
        </div>
      </section>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">Los recuentos se consultan al abrir el panel con la sesión administrativa; no hay sondeo periódico. Una raya indica dato no disponible, no cero. La analítica TEST cuenta observaciones recibidas; la monitorización técnica se integrará por separado.</p>
    </main>
  );
}
