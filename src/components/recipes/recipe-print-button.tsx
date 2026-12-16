"use client";

import { Printer } from "lucide-react";

export function RecipePrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition hover:border-brand hover:text-brand"
    >
      <Printer className="size-4" aria-hidden="true" />
      Imprimir receta
    </button>
  );
}
