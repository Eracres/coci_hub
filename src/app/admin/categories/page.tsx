import Image from "next/image";
import Link from "next/link";
import { BookOpen, Grid2X2, Plus, Search, Tags } from "lucide-react";
import { CategoryCreateForm } from "@/components/admin/categories/category-create-form";
import { CategoryDeleteControl } from "@/components/admin/categories/category-delete-control";
import { EditorialDialog } from "@/components/admin/editorial/editorial-dialog";
import { EditorialPagination, Metric, editorialButton, editorialCard, editorialInput, editorialPrimary } from "@/components/admin/editorial/editorial-controls";
import { getEditorialCategories } from "@/services/admin/admin-editorial-service";
import { parseCategoryEditorialQuery, categoryEditorialHref, type EditorialSearchParams } from "@/lib/admin/editorial-query";

const art: Record<string,string> = {
  "cocina-espanola":"/cuisine-art/cocina-espanola/cocina-espanola-panoramica.webp",
  "cocina-francesa":"/cuisine-art/cocina-francesa/cocina-francesa-panoramica.webp",
  "cocina-italiana":"/cuisine-art/cocina-italiana/cocina-italiana-panoramica.webp",
  "cocina-griega":"/cuisine-art/cocina-griega/cocina-griega-panoramica.webp",
  "cocina-mexicana":"/auth/mexican-kitchen.webp",
  "panaderia":"/auth/artisan-bakery.webp",
  "verduras":"/auth/herbs-and-garden.webp",
  "ensaladas":"/auth/herbs-and-garden.webp",
};
export default async function AdminCategoriesPage({searchParams}:{searchParams:Promise<EditorialSearchParams>}) {
  const request = parseCategoryEditorialQuery(await searchParams);
  const result = await getEditorialCategories(request);
  const query = { ...request, requestedPage: result.page };
  const href = (page:number)=>categoryEditorialHref(query,{requestedPage:page,create:false});
  const pagination = () => <EditorialPagination total={result.total} size={query.size} page={result.page} pages={result.pageCount} href={href}/>;
  const unknown = result.items.filter(category=>category.recipeCount===null).length;
  return <main className="mx-auto max-w-[1680px] px-4 py-7 sm:px-7 lg:py-8">
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-serif text-3xl font-semibold text-foreground sm:text-4xl">Categorías</h1><p className="mt-2 text-sm text-muted-foreground">Organiza y presenta las familias de recetas del recetario.</p></div>
      <Link prefetch={false} href={categoryEditorialHref(query,{create:true})} className={editorialPrimary}><Plus size={17} aria-hidden="true"/> Nueva categoría</Link>
    </header>
    <section aria-label="Indicadores de categorías" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Metric label="Categorías totales" count={result.globalCount} icon={<Tags size={18}/>}/>
      <Metric label="Con recetas en esta página" count={unknown?null:result.items.filter(c=>c.recipeCount!==null&&c.recipeCount>0).length} icon={<BookOpen size={18}/>} tone="text-secondary-hover"/>
      <Metric label="Sin recetas en esta página" count={unknown?null:result.items.filter(c=>c.recipeCount===0).length} icon={<Grid2X2 size={18}/>}/>
    </section>
    <section className={editorialCard}>
      <form method="get" action="/admin/categories" className="flex flex-wrap items-end gap-3 border-b border-border p-4">
        <label className="min-w-[180px] flex-1 text-xs font-semibold text-muted-foreground">Buscar por nombre<input type="search" maxLength={120} className={editorialInput+" mt-1 block w-full"} name="q" defaultValue={query.query} placeholder="Ej. Cocina francesa"/></label>
        <label className="text-xs font-semibold text-muted-foreground">Por página<select name="size" defaultValue={query.size} className={editorialInput+" mt-1 block"}><option>6</option><option>9</option><option>12</option></select></label>
        <button type="submit" className={editorialButton}><Search size={16} aria-hidden="true"/> Buscar / aplicar</button>
      </form>
      {pagination()}
      {result.items.length===0 ? <div className="border-y border-border px-5 py-12 text-center"><h2 className="font-serif text-xl font-semibold">No hay categorías en este listado</h2><p className="mt-2 text-sm text-muted-foreground">Prueba con otro nombre o crea una categoría.</p></div> :
        <div className="grid gap-3 border-y border-border p-4 sm:grid-cols-2 xl:grid-cols-3">{result.items.map(category=>{
          const image = art[category.slug];
          return <article key={category.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface">
            <div className="relative flex h-24 items-center justify-between overflow-hidden border-b border-border bg-page-muted px-4">
              {image ? <Image src={image} alt="" fill sizes="(max-width:640px) 100vw, (max-width:1280px) 45vw, 26vw" className="object-cover object-center"/> : <span aria-hidden="true" className="text-brand"><BookOpen size={31}/></span>}
              <span className="relative z-10 ml-auto rounded-lg border border-border bg-surface px-2 py-1 text-xs font-semibold text-foreground">{category.recipeCount===null?"Sin recuento":`${category.recipeCount} ${category.recipeCount===1?"receta":"recetas"}`}</span>
            </div>
            <div className="flex flex-1 flex-col p-4"><h2 className="break-words font-serif text-lg font-semibold">{category.name}</h2><p className="mt-1 break-all text-xs text-muted-foreground">/categories/{category.slug}</p>
              <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted-foreground" title={category.description ?? undefined}>{category.description||"Sin descripción"}</p>
              <div className="mt-auto flex flex-wrap items-start justify-between gap-2 border-t border-border pt-3"><Link prefetch={false} href={`/categories/${category.slug}`} className="py-2 text-xs font-semibold text-brand hover:underline">Ver categoría</Link><CategoryDeleteControl id={category.id} name={category.name} count={category.recipeCount}/></div>
            </div>
          </article>;
        })}</div>}
      {pagination()}
    </section>
    <p className="mt-3 text-xs leading-5 text-muted-foreground">Las relaciones se cuentan para las categorías de esta página. Si hay recetas vinculadas o el recuento no está disponible, se deshabilita la eliminación desde este panel.</p>
    {query.create && <EditorialDialog title="Nueva categoría" closeHref={categoryEditorialHref(query,{create:false})}><CategoryCreateForm/></EditorialDialog>}
  </main>;
}
