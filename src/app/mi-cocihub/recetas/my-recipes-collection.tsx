"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  ChefHat,
  Clock3,
  FilePenLine,
  LayoutGrid,
  List,
  Plus,
  Search,
  Send,
  X,
} from "lucide-react";

type RecipeStatus = "draft" | "pending_review" | "published" | "archived";
type Filter = RecipeStatus | "all";
type Order = "recent" | "title";
type View = "grid" | "list";

type RecipeItem = {
  id: string;
  title: string;
  status: RecipeStatus;
  card: ReactNode;
};

const statuses = [
  { status: "draft", label: "Borradores", icon: FilePenLine, surface: "border-brand/25 bg-brand/5", selected: "border-brand bg-brand/10", tint: "bg-brand/10 text-brand" },
  { status: "pending_review", label: "En revisión", icon: Clock3, surface: "border-accent/30 bg-accent/5", selected: "border-accent bg-accent/15", tint: "bg-accent/15 text-warning" },
  { status: "published", label: "Publicadas", icon: Send, surface: "border-secondary/25 bg-secondary/5", selected: "border-secondary bg-secondary/15", tint: "bg-secondary/15 text-secondary-hover" },
  { status: "archived", label: "Archivadas", icon: Archive, surface: "border-border bg-surface", selected: "border-muted-foreground bg-page-muted", tint: "bg-page-muted text-muted-foreground" },
] as const;

function normalizeTitle(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
}

function selectRecipes(items: RecipeItem[], filter: Filter, query: string, order: Order) {
  const text = normalizeTitle(query);
  const filtered = items.filter((item) =>
    (filter === "all" || item.status === filter) && normalizeTitle(item.title).includes(text),
  );
  if (order === "title") {
    return filtered.sort((a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" }));
  }
  // The existing server RPC already sorts by updated_at descending.
  return filtered;
}

export function MyRecipesCollection({
  items,
  initialStatus,
}: {
  items: RecipeItem[];
  initialStatus: RecipeStatus | null;
}) {
  const [filter, setFilter] = useState<Filter>(initialStatus ?? "all");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<Order>("recent");
  const [view, setView] = useState<View>("grid");

  const visible = selectRecipes(items, filter, query, order);
  const title = filter === "all" ? "Tu recetario" : statuses.find((item) => item.status === filter)?.label;
  const clearFilters = () => {
    setFilter("all");
    setQuery("");
  };

  return (
    <>
      <section aria-label="Filtrar por estado" className="mt-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {statuses.map(({ status, label, icon: StatusIcon, surface, selected, tint }) => (
          <button
            key={status}
            type="button"
            aria-pressed={filter === status}
            onClick={() => setFilter(filter === status ? "all" : status)}
            className={`group flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition hover:border-brand/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:p-5 ${filter === status ? selected : surface}`}
          >
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-12 ${tint}`}>
              <StatusIcon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block font-serif text-2xl leading-none sm:text-3xl">{items.filter((item) => item.status === status).length}</strong>
              <span className="mt-2 block text-sm font-semibold [overflow-wrap:anywhere]">{label}</span>
            </span>
            <ArrowRight className="hidden size-5 shrink-0 text-brand transition group-hover:translate-x-1 sm:block" aria-hidden="true" />
          </button>
        ))}
      </section>

      <section className="mt-7 border-t border-border pt-6" aria-labelledby="my-recipes-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="my-recipes-heading" className="font-serif text-2xl font-bold sm:text-3xl">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
              {visible.length} de {items.length} {items.length === 1 ? "receta" : "recetas"}
            </p>
          </div>
          {filter !== "all" || query ? (
            <button type="button" onClick={clearFilters} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:border-brand/50 hover:text-brand">
              <X className="size-4" aria-hidden="true" /> Ver todas
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 basis-full sm:basis-72 sm:max-w-lg">
            <Search className="pointer-events-none absolute top-3.5 left-4 size-5 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="my-recipes-search" className="sr-only">Buscar en mis recetas</label>
            <input id="my-recipes-search" value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Buscar por título…" className="h-12 w-full rounded-xl border border-border bg-surface pr-4 pl-12 text-base text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" />
          </div>
          <label htmlFor="my-recipes-sort" className="sr-only">Ordenar recetas</label>
          <select id="my-recipes-sort" value={order} onChange={(event) => setOrder(event.target.value === "title" ? "title" : "recent")} className="h-12 max-w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20">
            <option value="recent">Última actualización</option>
            <option value="title">Título: A–Z</option>
          </select>
          <div role="group" aria-label="Vista de recetas" className="ml-auto flex gap-1 rounded-xl border border-border bg-surface p-1">
            {([{ value: "grid", icon: LayoutGrid, label: "Vista de tarjetas" }, { value: "list", icon: List, label: "Vista de lista" }] as const).map(({ value, icon: ViewIcon, label }) => (
              <button key={value} type="button" aria-label={label} title={label} aria-pressed={view === value} onClick={() => setView(value)} className={`flex size-10 items-center justify-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-brand ${view === value ? "bg-brand/10 text-brand" : "text-muted-foreground hover:bg-page-muted hover:text-foreground"}`}>
                <ViewIcon className="size-5" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        {visible.length ? (
          <div className={`mt-5 grid gap-4 ${view === "grid" ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1"}`}>
            {visible.map((item) => <div key={item.id} className="min-w-0 h-full">{item.card}</div>)}
          </div>
        ) : (
          <div className="mt-5 rounded-3xl border border-dashed border-border bg-surface px-5 py-12 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              {items.length ? <Search className="size-7" aria-hidden="true" /> : <ChefHat className="size-7" aria-hidden="true" />}
            </span>
            <h3 className="mt-4 font-serif text-2xl font-bold">{items.length ? "No hay recetas que coincidan" : "Tu recetario todavía está vacío"}</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">{items.length ? "Prueba otra búsqueda o consulta todos los estados." : "Empieza creando tu primera receta para compartirla con la comunidad."}</p>
            {items.length ? (
              <button type="button" onClick={clearFilters} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-page-muted px-5 py-3 text-sm font-semibold hover:border-brand/50">Ver todas las recetas</button>
            ) : (
              <Link href="/mi-cocihub/recetas/nueva" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-inverse hover:bg-brand-hover"><Plus className="size-4" aria-hidden="true" /> Crear mi primera receta</Link>
            )}
          </div>
        )}
      </section>
    </>
  );
}
