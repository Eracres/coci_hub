import {
  ArrowRight,
  Check,
} from "lucide-react";

import Link from "next/link";


export type RecipeEditorStep = {
  key:
    string;

  label:
    string;

  href:
    string;

  completed:
    boolean;

  current:
    boolean;

  optional?:
    boolean;

  final?:
    boolean;
};


type RecipeEditorStepperProps = {
  steps:
    RecipeEditorStep[];
};


export function RecipeEditorStepper({
  steps,
}: RecipeEditorStepperProps) {
  const currentStep = steps.find((step) => step.current);
  const completed = steps.filter((step) => !step.optional && !step.final && step.completed).length;
  const total = steps.filter((step) => !step.optional && !step.final).length;
  const stepNavigation = (
      <nav
        className="space-y-1 p-2.5"
        aria-label="Pasos de la receta"
      >
        {steps.map(
          (
            step,
            index,
          ) => {
            const number =
              String(
                index + 1,
              ).padStart(
                2,
                "0",
              );


            return (
              <div
                key={
                  step.key
                }
                className={
                  step.final
                    ? "mt-3 border-t border-border pt-3"
                    : undefined
                }
              >
                <Link
                  href={
                    step.href
                  }
                  aria-current={
                    step.current
                      ? "step"
                      : undefined
                  }
                  className={`group flex min-h-[48px] items-center gap-2 rounded-xl px-2.5 py-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    step.current
                      ? "border border-brand/20 bg-brand/[0.055] shadow-sm"
                      : "border border-transparent hover:bg-page-muted/70"
                  }`}
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                      step.current
                        ? "bg-brand text-inverse shadow-sm"
                        : step.completed
                          ? "bg-secondary/15 text-secondary-hover"
                          : "bg-page-muted text-muted-foreground"
                    }`}
                  >
                    {
                      number
                    }
                  </span>


                  <span className="min-w-0 flex-1 break-words">
                    <span
                      className={`block text-sm ${
                        step.current
                          ? "font-bold text-foreground"
                          : "font-semibold text-foreground"
                      }`}
                    >
                      {
                        step.label
                      }
                    </span>


                    {step.current ? (
                      <span className="mt-0.5 block text-xs font-medium text-brand-hover">
                        Estás aquí
                      </span>
                    ) : null}
                  </span>


                  {step.optional ? (
                    <span className="rounded-full border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[color:var(--ch-feedback-warning-fg)]">
                      Opcional
                    </span>

                  ) : step.completed ? (
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary-hover text-inverse">
                      <Check
                        className="size-4"
                        aria-hidden="true"
                      />
                    </span>

                  ) : step.final ? (
                    <ArrowRight
                      className="size-5 shrink-0 text-brand transition group-hover:translate-x-1"
                      aria-hidden="true"
                    />

                  ) : (
                    <span
                      className="size-2.5 shrink-0 rounded-full border-2 border-border-strong"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </div>
            );
          },
        )}
      </nav>
  );

  return (
    <>
      <aside className="hidden min-w-0 rounded-2xl border border-border bg-surface shadow-sm lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
        <div className="border-b border-border px-4 py-4">
          <h2 className="font-serif text-xl font-bold">Tu receta</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {completed} de {total} apartados obligatorios
          </p>
        </div>
        {stepNavigation}
      </aside>

      <details key={currentStep?.key} className="min-w-0 rounded-2xl border border-border bg-surface shadow-sm lg:hidden">
        <summary className="cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand">
          <span className="ml-1 text-brand-hover">Ir a apartado:</span>{" "}
          {currentStep?.label ?? "Tu receta"}
          <span className="ml-2 text-muted-foreground">({completed}/{total})</span>
        </summary>
        <div className="border-t border-border">
          {stepNavigation}
        </div>
      </details>
    </>
  );
}
