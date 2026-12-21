"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

export function EditorialDialog({ title, children, closeHref }: { title: string; children: ReactNode; closeHref: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return <dialog ref={ref} aria-labelledby="editorial-dialog-title" onCancel={(event)=>{ event.preventDefault(); router.replace(closeHref); }} className="fixed inset-0 m-auto max-h-[85dvh] w-[94vw] max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-lg backdrop:bg-black/55">
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4">
      <h2 id="editorial-dialog-title" className="font-serif text-xl font-semibold">{title}</h2>
      <button type="button" onClick={()=>router.replace(closeHref)} aria-label="Cerrar ventana" className="grid size-10 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground"><X size={20} aria-hidden="true"/></button>
    </div>
    <div className="p-5">{children}</div>
  </dialog>;
}
