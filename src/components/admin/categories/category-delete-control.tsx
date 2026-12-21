"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteEmptyCategoryAction } from "@/app/admin/categories/actions";

export function CategoryDeleteControl({ id, name, count }: { id: string; name: string; count: number | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const enabled = count === 0;
  return <div className="min-w-0">
    <button type="button" disabled={!enabled || pending} title={count === null ? "No se ha podido comprobar si hay recetas" : count > 0 ? "Tiene recetas vinculadas" : "Eliminar categoría"} onClick={()=>{
      if (!enabled || !window.confirm(`¿Eliminar definitivamente la categoría «${name}»? Se comprobarán sus recetas vinculadas antes de usar la operación de borrado existente.`)) return;
      setMessage("");
      start(async ()=>{
        try {
          const result = await deleteEmptyCategoryAction(id);
          if (result.success) router.refresh();
          else setMessage(result.message ?? "No se pudo eliminar.");
        } catch { setMessage("No se pudo completar la operación."); }
      });
    }} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-error/25 bg-error/5 px-2.5 text-xs font-semibold text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-50"><Trash2 size={14} aria-hidden="true"/>{pending?"Eliminando…":"Eliminar"}</button>
    {message && <p role="alert" className="mt-2 text-xs text-error">{message}</p>}
  </div>;
}
