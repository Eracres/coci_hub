import Link from "next/link";
import { CheckCircle2, Clock3, Pencil, Plus, Search, Tags, CircleOff } from "lucide-react";
import { FoodCatalogEditor } from "@/components/admin/ingredients/food-catalog-editor";
import { FoodCatalogDialog } from "@/components/admin/ingredients/food-catalog-dialog";
import { EditorialPagination, EditorialTabs, Metric, editorialButton, editorialCard, editorialInput, editorialPrimary } from "@/components/admin/editorial/editorial-controls";
import { parseIngredientEditorialQuery, ingredientEditorialHref } from "@/lib/admin/editorial-b2-query";
import type { EditorialSearchParams } from "@/lib/admin/editorial-query";
import type { CatalogStatus } from "@/schemas/admin-food-catalog-query-schema";
import { getIngredientEditorialData } from "@/services/admin/admin-editorial-b2-service";

export async function AdminIngredientsEditorial({params}:{params:EditorialSearchParams}) {
  const request = parseIngredientEditorialQuery(params);
  const data = await getIngredientEditorialData(request);
  const query = {...request, requestedPage:data.page};
  const href = (page:number)=>ingredientEditorialHref(query,{requestedPage:page,editId:""});
  const catalogHref = href(data.page);
  const pagination = ()=><EditorialPagination total={data.filteredTotal} size={data.pageSize} page={data.page} pages={data.pageCount} href={href}/>;
  const names = new Map(data.allergens.map(a=>[a.id,a.name]));
  return <main className="mx-auto max-w-[1680px] px-4 py-7 sm:px-7 lg:py-8">
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-serif text-3xl font-semibold text-foreground sm:text-4xl">Ingredientes</h1><p className="mt-2 text-sm text-muted-foreground">Gestiona alimentos canónicos, alias y relaciones con alérgenos.</p></div>
      <Link prefetch={false} href={ingredientEditorialHref(query,{editId:"new"})} className={editorialPrimary}><Plus size={17} aria-hidden="true"/> Nuevo ingrediente</Link>
    </header>
    <section aria-label="Indicadores del catálogo" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Metric label="Catálogo" count={data.statistics.total} icon={<Tags size={18}/>}/>
      <Metric label="Pendientes" count={data.statistics.pending} icon={<Clock3 size={18}/>} tone="text-warning"/>
      <Metric label="Revisados" count={data.statistics.reviewed} icon={<CheckCircle2 size={18}/>} tone="text-secondary-hover"/>
      <Metric label="Inactivos" count={data.statistics.inactive} icon={<CircleOff size={18}/>}/>
    </section>
    <section className={editorialCard}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border p-4">
        <form method="get" action="/admin/ingredients" className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
          <label className="min-w-[180px] flex-1 text-xs font-semibold text-muted-foreground">Buscar ingrediente<input key={query.query} name="q" type="search" maxLength={160} defaultValue={query.query} placeholder="Nombre, slug, alias, keyword o alérgeno..." className={editorialInput+" mt-1 block w-full"}/></label>
          {query.status!=="all" && <input type="hidden" name="status" value={query.status}/>}
          <label className="text-xs font-semibold text-muted-foreground">Por página<select name="size" defaultValue={query.size} className={editorialInput+" mt-1 block"}><option>5</option><option>8</option><option>12</option></select></label>
          <button type="submit" className={editorialButton}><Search size={16}/> Buscar / aplicar</button>
        </form>
        <EditorialTabs label="Estado del catálogo" selected={query.status} items={[["all","Todos"],["pending","Pendientes"],["reviewed","Revisados"],["inactive","Inactivos"]]} href={status=>ingredientEditorialHref(query,{status:status as CatalogStatus,requestedPage:1,editId:""})}/>
      </div>
      {pagination()}
      {data.items.length===0 ? <div className="border-y border-border px-5 py-12 text-center"><h2 className="font-serif text-xl font-semibold">No hay coincidencias</h2><p className="mt-2 text-sm text-muted-foreground">Prueba con otro término o cambia el filtro.</p></div> :
        <div className="overflow-x-auto border-y border-border"><table className="w-full min-w-[780px] table-fixed text-left text-sm">
          <thead className="bg-page-muted/60 text-xs text-muted-foreground"><tr>
            <th scope="col" className="w-[23%] px-4 py-3">Alimento canónico</th><th scope="col" className="w-[29%] px-4 py-3">Alias reconocidos</th><th scope="col" className="w-[27%] px-4 py-3">Alérgenos vinculados</th><th scope="col" className="w-[13%] px-4 py-3">Estado</th><th scope="col" className="w-[8%] px-4 py-3 text-right">Acciones</th>
          </tr></thead>
          <tbody className="divide-y divide-border">{data.items.map(item=>{
            const allergens = item.allergenIds.map(id=>names.get(id)??"Relación no disponible");
            return <tr key={item.id} className="hover:bg-page-muted/30">
              <td className="px-4 py-3"><div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-page-muted font-serif text-lg font-bold text-brand">{Array.from(item.name)[0]?.toUpperCase()}</span><div className="min-w-0"><p className="break-words font-semibold">{item.name}</p><p className="break-all text-xs text-muted-foreground">{item.slug}</p></div></div></td>
              <td className="px-4 py-3"><p className="line-clamp-2 break-words" title={item.aliases.join(", ")}>{item.aliases.join(", ")||"—"}</p>{item.keywords.length>0&&<p className="mt-1 text-xs text-muted-foreground">{item.keywords.length} keywords</p>}</td>
              <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{allergens.length ? allergens.map((name,i)=><span key={item.allergenIds[i]} className="rounded-md bg-warning/10 px-2 py-1 text-xs font-semibold text-warning">{name}</span>) : <span className="text-xs text-muted-foreground">{item.allergenReviewedAt?"Ninguno confirmado":"Sin relación registrada · sin revisar"}</span>}</div></td>
              <td className="px-4 py-3"><div className="flex flex-wrap gap-1"><span className={"rounded-md px-2 py-1 text-xs font-semibold "+(item.allergenReviewedAt?"bg-secondary/15 text-secondary-hover":"bg-warning/10 text-warning")}>{item.allergenReviewedAt?"Revisado":"Pendiente"}</span>{!item.isActive&&<span className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">Inactivo</span>}</div></td>
              <td className="px-4 py-3 text-right"><Link prefetch={false} href={ingredientEditorialHref(query,{editId:item.id})} className={editorialButton+" min-h-9 px-2 text-xs"}><Pencil size={14} aria-hidden="true"/> Editar</Link></td>
            </tr>;
          })}</tbody>
        </table></div>}
      {pagination()}
    </section>
    <p className="mt-3 text-xs text-muted-foreground">El estado de revisión y la actividad son independientes: un ingrediente inactivo puede estar revisado o pendiente.</p>
    {query.editId&&<FoodCatalogDialog title={query.editId==="new"?"Nuevo ingrediente":data.selectedItem?.name??"Ingrediente no disponible"} closeHref={catalogHref}>
      {query.editId==="new"||data.selectedItem?<FoodCatalogEditor key={query.editId} foodItem={data.selectedItem} allergens={data.allergens} catalogHref={catalogHref}/>:<p role="status" className="text-sm text-muted-foreground">El ingrediente ya no existe o no está disponible.</p>}
    </FoodCatalogDialog>}
  </main>;
}
