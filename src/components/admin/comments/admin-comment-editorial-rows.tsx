/* eslint-disable @next/next/no-img-element */
"use client";
import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Trash2, ExternalLink } from "lucide-react";
import { deleteAdminRecipeCommentAction, setAdminRecipeCommentHiddenAction } from "@/app/admin/comments/actions";
import type { AdminRecipeComment } from "@/services/recipes/admin-recipe-comment-service";

const date = new Intl.DateTimeFormat("es-ES",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Madrid"});
const button="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand";
export function AdminCommentEditorialRows({comments}:{comments:AdminRecipeComment[]}) {
  const router=useRouter();
  const [pending,startTransition]=useTransition();
  const [message,setMessage]=useState<{success:boolean;warning?:boolean;text:string}|null>(null);
  const locked=useRef(false);
  function moderate(comment:AdminRecipeComment,remove:boolean) {
    if(locked.current||pending)return;
    if(remove&&!window.confirm("Esta acción eliminará definitivamente el comentario. Sus fotografías, si existen, quedarán pendientes de limpieza. ¿Quieres continuar?"))return;
    locked.current=true;
    setMessage(null);
    startTransition(async()=>{
      try{
        const result=remove?await deleteAdminRecipeCommentAction(comment.id,comment.recipeSlug):await setAdminRecipeCommentHiddenAction(comment.id,!comment.isHidden,comment.recipeSlug);
        setMessage({success:result.success,warning:result.warning,text:result.message});
        if(result.success)router.refresh();
      }catch{
        setMessage({success:false,text:"No se pudo confirmar la operación. Actualiza el listado antes de volver a intentarlo."});
      }finally{locked.current=false;}
    });
  }
  return <div aria-busy={pending}>
    {message&&<p role="status" className={"mx-4 my-3 rounded-lg border border-border p-3 text-sm "+(!message.success?"text-error":message.warning?"text-warning":"text-secondary-hover")}>{message.text}</p>}
    {comments.length===0?<p className="p-8 text-center text-sm text-muted-foreground">No hay comentarios que coincidan con el filtro.</p>:<div className="divide-y divide-border">{comments.map(c=><article key={c.id} className="flex min-w-0 gap-3 px-4 py-4">
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-page-muted text-xs font-bold text-brand">{Array.from(c.authorDisplayName).slice(0,2).join("").toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><strong className="break-words text-sm">{c.authorDisplayName}</strong><span className={"rounded-md px-2 py-1 text-xs font-semibold "+(c.isHidden?"bg-warning/10 text-warning":"bg-secondary/15 text-secondary-hover")}>{c.isHidden?"● Oculto":"● Visible"}</span><time dateTime={c.createdAt} className="text-xs text-muted-foreground">{date.format(new Date(c.createdAt))}</time>{c.createdAt!==c.updatedAt&&<span className="text-xs text-muted-foreground">Editado</span>}</div>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{c.body}</p>
        {c.images.length>0&&<div className="mt-2 flex flex-wrap gap-2">{c.images.map((image,i)=><a key={image.path} href={image.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-border p-1.5 pr-2 text-xs text-muted-foreground hover:text-brand"><img src={image.url} alt="" width={42} height={34} loading="lazy" className="h-[34px] w-[42px] rounded object-cover"/> Ver foto {i+1}<ExternalLink size={12} aria-hidden="true"/></a>)}</div>}
        {c.isHidden&&c.hiddenAt&&<p className="mt-2 text-xs leading-5 text-warning">Ocultado el {date.format(new Date(c.hiddenAt))}{c.hiddenByDisplayName?" por "+c.hiddenByDisplayName:""}.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={()=>moderate(c,false)} className={button+" border-border bg-surface hover:bg-page-muted"}>{c.isHidden?<Eye size={14} aria-hidden="true"/>:<EyeOff size={14} aria-hidden="true"/>}{c.isHidden?"Restaurar":"Ocultar"}</button>
          <button type="button" disabled={pending} onClick={()=>moderate(c,true)} className={button+" border-error/25 bg-error/5 text-error hover:bg-error/10"}><Trash2 size={14} aria-hidden="true"/> Eliminar</button>
        </div>
      </div>
    </article>)}</div>}
  </div>;
}
