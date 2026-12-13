"use client";

import Link from "next/link";

import {
  AlertTriangle,
  Home,
  RefreshCcw,
} from "lucide-react";


type ErrorStateProps = {
  title:
    string;

  description:
    string;

  reset:
    () => void;

  showHomeLink?:
    boolean;
};


export function ErrorState({
  title,
  description,
  reset,
  showHomeLink = true,
}: ErrorStateProps) {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-4 py-16">
      <div className="cocihub-state-panel w-full p-6 text-center sm:p-10">
        <span className="cocihub-state-icon mx-auto size-16 cocihub-feedback--error">
          <AlertTriangle
            className="size-8"
            aria-hidden="true"
          />
        </span>


        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.16em] cocihub-feedback-error-text">
          Algo no ha salido como
          esperábamos
        </p>


        <h1 className="mt-3 font-serif text-3xl font-bold text-foreground sm:text-4xl">
          {title}
        </h1>


        <p className="mx-auto mt-4 max-w-xl leading-7 text-muted-foreground">
          {description}
        </p>


        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={
              reset
            }
            className="cocihub-button cocihub-button--primary cocihub-button--lg"
          >
            <RefreshCcw
              className="size-4"
              aria-hidden="true"
            />

            Intentar de nuevo
          </button>


          {showHomeLink ? (
            <Link
              href="/"
              className="cocihub-button cocihub-button--outline cocihub-button--lg"
            >
              <Home
                className="size-4"
                aria-hidden="true"
              />

              Volver al inicio
            </Link>
          ) : null}
        </div>


        <p className="mt-7 text-xs leading-5 text-muted-foreground">
          Si el problema continúa,
          vuelve a intentarlo dentro
          de unos minutos.
        </p>
      </div>
    </section>
  );
}