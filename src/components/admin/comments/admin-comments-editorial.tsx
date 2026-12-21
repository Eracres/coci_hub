import Link from "next/link";
import { Eye, EyeOff, MessageCircle, Search, ExternalLink } from "lucide-react";
import { EditorialPagination, EditorialTabs, Metric, editorialButton, editorialCard, editorialInput } from "@/components/admin/editorial/editorial-controls";
import { AdminCommentEditorialRows } from "@/components/admin/comments/admin-comment-editorial-rows";
import { parseCommentEditorialQuery, commentEditorialHref, type CommentStatus } from "@/lib/admin/editorial-b2-query";
import type { EditorialSearchParams } from "@/lib/admin/editorial-query";
import { getCommentEditorialData } from "@/services/admin/admin-editorial-b2-service";

const date=new Intl.DateTimeFormat("es-ES",{dateStyle:"medium",timeZone:"Europe/Madrid"});
export async function AdminCommentsEditorial({params}:{params:EditorialSearchParams}) {
  const request=parseCommentEditorialQuery(params);
  const d=await getCommentEditorialData(request);
  const query={...request,recipePage:d.groupPage,recipeId:d.selectedId,commentPage:d.commentPage};
  const recipePager=()=><EditorialPagination total={d.groupTotal} size={6} page={d.groupPage} pages={d.groupPages} href={page=>commentEditorialHref(query,{recipePage:page,recipeId:null,commentPage:1})}/>;
  const commentPager=()=><EditorialPagination total={d.commentTotal} size={5} page={d.commentPage} pages={d.commentPages} href={page=>commentEditorialHref(query,{commentPage:page})}/>;
  return <main className="mx-auto max-w-[1680px] px-4 py-7 sm:px-7 lg:py-8">
    <header className="mb-6"><h1 className="font-serif text-3xl font-semibold text-foreground sm:text-4xl">Comentarios</h1><p className="mt-2 text-sm text-muted-foreground">Modera los comentarios de cada receta, ordenados por fecha de publicación.</p></header>
    <section aria-label="Indicadores de moderación" className="mb-4 grid gap-3 sm:grid-cols-3">
      <Metric label="Comentarios" count={d.statistics.total} icon={<MessageCircle size={18}/>}/>
      <Metric label="Visibles" count={d.statistics.visible} icon={<Eye size={18}/>} tone="text-secondary-hover"/>
      <Metric label="Ocultos" count={d.statistics.hidden} icon={<EyeOff size={18}/>} tone="text-warning"/>
    </section>
    <section className={editorialCard+" mb-4 flex flex-wrap items-end justify-between gap-4 p-4"}>
      <form method="get" action="/admin/comments" className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
        <label className="min-w-[180px] flex-1 text-xs font-semibold text-muted-foreground">Buscar receta por título<input key={query.query} type="search" name="q" maxLength={160} defaultValue={query.query} placeholder="Ej. Panettone..." className={editorialInput+" mt-1 block w-full"}/></label>
        {query.status!=="all"&&<input type="hidden" name="status" value={query.status}/>}
        <button type="submit" className={editorialButton}><Search size={16}/> Buscar</button>
      </form>
      <EditorialTabs label="Visibilidad de comentarios" items={[["all","Todos"],["visible","Visibles"],["hidden","Ocultos"]]} selected={query.status} href={status=>commentEditorialHref(query,{status:status as CommentStatus,recipePage:1,recipeId:null,commentPage:1})}/>
      <p className="self-center text-xs text-muted-foreground">Más recientes primero ↓</p>
    </section>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className={editorialCard}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-4"><div><h2 className="font-serif text-xl font-semibold">Recetas con comentarios</h2><p className="mt-1 text-xs text-muted-foreground">Último comentario coincidente primero</p></div><span className="text-xs font-semibold text-muted-foreground">{d.groupTotal} recetas</span></header>
        {recipePager()}
        {d.groups.length===0?<p className="border-y border-border p-8 text-center text-sm text-muted-foreground">No hay recetas con comentarios que coincidan.</p>:<div className="divide-y divide-border border-y border-border">{d.groups.map(g=><Link prefetch={false} key={g.id} href={commentEditorialHref(query,{recipeId:g.id,commentPage:1})} aria-current={g.id===d.selectedId?"true":undefined} className={"flex items-center gap-3 border-l-[3px] px-4 py-4 hover:bg-page-muted "+(g.id===d.selectedId?"border-brand bg-brand/5":"border-transparent")}>
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-page-muted font-serif text-lg font-bold text-brand">{Array.from(g.title)[0]?.toUpperCase()}</span>
          <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{g.title}</span><span className="mt-1 block text-xs text-muted-foreground">Último: {date.format(new Date(g.latest))}</span></span>
          <span className="shrink-0 text-right"><span className="block text-sm font-bold tabular-nums">{g.matched}</span><span className="block text-xs text-warning">{g.hidden} ocultos de {g.total}</span></span>
        </Link>)}</div>}
        {recipePager()}
      </section>
      <section className={editorialCard}>
        {d.selectedGroup?<><header className="flex flex-wrap items-start justify-between gap-2 border-b border-border p-4">
          <div className="min-w-0"><h2 className="break-words font-serif text-2xl font-semibold">{d.selectedGroup.title}</h2><p className="mt-1 text-xs text-muted-foreground">{d.selectedGroup.total} comentarios en total · {d.selectedGroup.hidden} ocultos</p></div>
          <div className="flex flex-wrap gap-2"><Link prefetch={false} href={"/admin/recipes/"+d.selectedGroup.id+"/edit"} className={editorialButton+" text-xs"}>Ver receta</Link><Link prefetch={false} href={"/recipes/"+encodeURIComponent(d.selectedGroup.slug)} target="_blank" rel="noopener noreferrer" className={editorialButton+" text-xs"}>Pública <ExternalLink size={13} aria-hidden="true"/></Link></div>
        </header>{commentPager()}</>:<header className="border-b border-border p-4"><h2 className="font-serif text-xl font-semibold">Comentarios de la receta</h2></header>}
        <AdminCommentEditorialRows comments={d.comments}/>
        {d.selectedGroup&&commentPager()}
      </section>
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Los comentarios ocultos no aparecen en la receta pública y pueden restaurarse. Eliminar es definitivo.</p>
  </main>;
}
