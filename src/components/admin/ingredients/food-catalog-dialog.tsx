"use client";
import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { X } from "lucide-react";

// Both the close control and Escape follow the same anchor navigation
// as the existing editor, including its capture-phase unsaved/save guard.
export function FoodCatalogDialog({title,children,closeHref}:{title:string;children:ReactNode;closeHref:string}) {
  const ref=useRef<HTMLDialogElement>(null);
  const close=useRef<HTMLAnchorElement>(null);
  useEffect(()=>{
    const dialog=ref.current;
    if(dialog&&!dialog.open)dialog.showModal();
    return ()=>{if(dialog?.open)dialog.close();};
  },[]);
  return <dialog ref={ref} aria-labelledby="food-dialog-title" onCancel={event=>{event.preventDefault();close.current?.click();}} className="fixed inset-0 m-auto max-h-[85dvh] w-[94vw] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-lg backdrop:bg-black/55">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-3"><h2 id="food-dialog-title" className="font-serif text-xl font-semibold">{title}</h2><Link ref={close} prefetch={false} href={closeHref} aria-label="Cerrar ventana" className="grid size-10 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground"><X size={20} aria-hidden="true"/></Link></header>
    <div className="p-3 sm:p-5">{children}</div>
  </dialog>;
}
