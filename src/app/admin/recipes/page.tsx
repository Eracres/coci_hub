import Link from "next/link";
import { Archive, Bot, ChefHat, Clock3, Eye, FilePlus2, Pencil, Search, LayoutGrid, List } from "lucide-react";
import { parseRecipeEditorialQuery, recipeEditorialHref, recipeStatuses, type EditorialSearchParams } from "@/lib/admin/editorial-query";
import { getEditorialRecipes, type EditorialRecipe } from "@/services/admin/admin-editorial-service";
import { EditorialPagination, EditorialTabs, Metric, editorialButton, editorialCard, editorialInput, editorialPrimary } from "@/components/admin/editorial/editorial-controls";

const statusItems = [["all","Todas"],["published","Publicadas"],["draft","Borradores"],["pending_review","En revisión"],["archived","Archivadas"]] as const;
const statusLabels: Record<string, string> = { published:"Publicada", draft:"Borrador", pending_review:"En revisión", archived:"Archivada" };
const dateFormat = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeZone: "Europe/Madrid" });

function RecipeStatus({ status }: { status:string }) {
  return <span className={"inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold " + (status==="published" ? "bg-secondary/15 text-secondary-hover" : status==="pending_review" ? "bg-warning/15 text-warning" : "bg-page-muted text-muted-foreground")}><span className="size-1.5 rounded-full bg-current" aria-hidden="true"/>{statusLabels[status] ?? status}</span>;
}
function RecipeLinks({recipe}:{recipe:EditorialRecipe}) {
  return <div className="flex flex-wrap gap-2">
    <Link prefetch={false} href={`/admin/recipes/${recipe.id}/preview`} className={editorialButton}><Eye size={15} aria-hidden="true"/> Vista previa</Link>
    <Link prefetch={false} href={`/admin/recipes/${recipe.id}/edit`} className={editorialButton + (recipe.status==="pending_review" ? " border-brand/40 text-brand" : "")}><Pencil size={15} aria-hidden="true"/>{recipe.status==="pending_review" ? "Revisar" : "Editar"}</Link>
  </div>;
}
export default async function AdminRecipesPage({searchParams}:{searchParams:Promise<EditorialSearchParams>}) {
  const request = parseRecipeEditorialQuery(await searchParams);
  const result = await getEditorialRecipes(request);
  const query = {...request, requestedPage:result.page};
  const href = (page:number) => recipeEditorialHref(query,{requestedPage:page});
  const pagination = () => <EditorialPagination total={result.total} size={query.size} page={result.page} pages={result.pageCount} href={href}/>;
  function recipeCategories(recipe:EditorialRecipe) {
    const data = result.categoryLabels[recipe.id];
    return data?.labels == null ? "No disponible" : data.labels.length ? data.labels.join(" · ") + (data.extra ? ` +${data.extra}` : "") : "Sin categoría";
  }
  function updated(recipe:EditorialRecipe) {
    const date = new Date(recipe.updated_at);
    return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
  }
  return <main className="mx-auto max-w-[1680px] px-4 py-7 sm:px-7 lg:py-8">
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-serif text-3xl font-semibold text-foreground sm:text-4xl">Recetas</h1><p className="mt-2 text-sm text-muted-foreground">Controla el estado editorial y accede al editor de cada receta.</p></div>
      <div className="flex flex-wrap gap-2">
        <Link prefetch={false} href="/admin/recipes/import" className={editorialButton}><Bot size={17} aria-hidden="true"/> Importar con IA</Link>
        <Link prefetch={false} href="/admin/recipes/new" className={editorialPrimary}><FilePlus2 size={17} aria-hidden="true"/> Nueva receta</Link>
      </div>
    </header>
    <section aria-label="Estados de publicación" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Metric label="Publicadas" count={result.stats.published} icon={<ChefHat size={18}/>} tone="text-secondary-hover"/>
      <Metric label="Borradores" count={result.stats.draft} icon={<FilePlus2 size={18}/>}/>
      <Metric label="En revisión" count={result.stats.pending_review} icon={<Clock3 size={18}/>} tone="text-warning"/>
      <Metric label="Archivadas" count={result.stats.archived} icon={<Archive size={18}/>}/>
    </section>
    <section className={editorialCard}>
      <form method="get" action="/admin/recipes" className="flex flex-wrap items-end gap-3 p-4">
        <input type="hidden" name="status" value={query.status}/><input type="hidden" name="view" value={query.layout}/>
        <label className="min-w-[180px] flex-1 text-xs font-semibold text-muted-foreground">Buscar por título<input type="search" maxLength={120} className={editorialInput + " mt-1 block w-full"} name="q" defaultValue={query.query} placeholder="Ej. Panettone"/></label>
        <label className="text-xs font-semibold text-muted-foreground">Orden<select name="sort" defaultValue={query.sort} className={editorialInput+" mt-1 block"}><option value="recent">Última actualización</option><option value="name">Título A–Z</option></select></label>
        <label className="text-xs font-semibold text-muted-foreground">Por página<select name="size" defaultValue={query.size} className={editorialInput+" mt-1 block"}><option>5</option><option>8</option><option>12</option></select></label>
        <button type="submit" className={editorialButton}><Search size={16} aria-hidden="true"/> Buscar / aplicar</button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border px-4 py-3">
        <EditorialTabs label="Filtrar recetas" items={statusItems} selected={query.status} href={(key) => recipeEditorialHref(query,{status:recipeStatuses.find(s=>s===key) ?? "all",requestedPage:1})}/>
        <div className="flex gap-2" aria-label="Vista del listado">
          <Link prefetch={false} className={editorialButton+(query.layout==="table"?" border-brand/40 text-brand":"")} aria-current={query.layout==="table"?"page":undefined} href={recipeEditorialHref(query,{layout:"table"})}><List size={16} aria-hidden="true"/> Tabla</Link>
          <Link prefetch={false} className={editorialButton+(query.layout==="cards"?" border-brand/40 text-brand":"")} aria-current={query.layout==="cards"?"page":undefined} href={recipeEditorialHref(query,{layout:"cards"})}><LayoutGrid size={16} aria-hidden="true"/> Tarjetas</Link>
        </div>
      </div>
      {pagination()}
      {!result.items.length ? <div className="border-y border-border px-5 py-12 text-center"><h2 className="font-serif text-xl font-semibold">No hay recetas en este listado</h2><p className="mt-2 text-sm text-muted-foreground">Cambia los filtros o crea una receta nueva.</p></div> : query.layout==="cards" ?
        <div className="grid gap-3 border-y border-border p-4 sm:grid-cols-2 2xl:grid-cols-3">{result.items.map(recipe=><article key={recipe.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-page-muted/30 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="grid size-10 place-items-center rounded-lg bg-page-muted text-brand"><ChefHat size={20} aria-hidden="true"/></span><RecipeStatus status={recipe.status}/></div><h2 className="break-words font-serif text-xl font-semibold">{recipe.title}</h2><p className="text-xs text-muted-foreground">{recipeCategories(recipe)} · {updated(recipe)}</p>{recipe.short_description&&<p className="line-clamp-2 text-sm text-muted-foreground">{recipe.short_description}</p>}<div className="mt-auto pt-2"><RecipeLinks recipe={recipe}/></div></article>)}</div> :
        <div className="overflow-x-auto border-y border-border"><table className="w-full min-w-[690px] text-left text-sm"><thead className="bg-page-muted/60 text-xs text-muted-foreground"><tr>{["Receta","Categorías","Estado","Actualizada","Acciones"].map(name=><th key={name} scope="col" className="px-4 py-3 font-semibold">{name}</th>)}</tr></thead><tbody className="divide-y divide-border">{result.items.map(recipe=><tr key={recipe.id} className="hover:bg-page-muted/30"><td className="px-4 py-3"><div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-page-muted text-brand"><ChefHat size={18} aria-hidden="true"/></span><div className="min-w-0"><p className="font-semibold">{recipe.title}</p><p className="max-w-[200px] truncate text-xs text-muted-foreground" title={recipe.slug}>/recipes/{recipe.slug}</p></div></div></td><td className="max-w-[200px] px-4 py-3 text-xs text-muted-foreground">{recipeCategories(recipe)}</td><td className="px-4 py-3"><RecipeStatus status={recipe.status}/></td><td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{updated(recipe)}</td><td className="px-4 py-3"><RecipeLinks recipe={recipe}/></td></tr>)}</tbody></table></div>}
      {pagination()}
    </section>
    <p className="mt-3 text-xs text-muted-foreground">Los recuentos por estado corresponden al catálogo administrativo completo, no a la página filtrada. Las etiquetas se consultan solo para las recetas de esta página.</p>
  </main>;
}
