"use client";

import Link from "next/link";

import {
  AtSign,
  Loader2,
  LockKeyhole,
  Mail,
  Save,
  UserRound,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  updateMyProfileAction,
} from "./profile-actions";


type ProfileFormProps = {
  initialDisplayName:
    string;

  initialUsername:
    string;

  email:
    string | null;

  emailChangeEnabled?: boolean;
};


export function ProfileForm({
  initialDisplayName,
  initialUsername,
  email,
  emailChangeEnabled = false,
}: ProfileFormProps) {
  const router =
    useRouter();


  const [
    displayName,
    setDisplayName,
  ] =
    useState(
      initialDisplayName,
    );


  const [
    username,
    setUsername,
  ] =
    useState(
      initialUsername,
    );


  const [
    message,
    setMessage,
  ] =
    useState<
      string | null
    >(
      null,
    );


  const [
    isSaving,
    setIsSaving,
  ] =
    useState(
      false,
    );


  async function handleSubmit(
    event:
      React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();


    setMessage(
      null,
    );


    const formData =
      new FormData();


    formData.set(
      "displayName",
      displayName,
    );


    formData.set(
      "username",
      username,
    );


    setIsSaving(
      true,
    );


    try {
      const result =
        await updateMyProfileAction(
          formData,
        );


      setMessage(
        result.message ??
        (
          result.success
            ? "Perfil actualizado."
            : "No se pudo actualizar el perfil."
        ),
      );


      if (
        result.success
      ) {
        router.refresh();
      }

    } finally {
      setIsSaving(
        false,
      );
    }
  }


  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      {/* =================================================
          HEADER
      ================================================= */}

      <header className="border-b border-border px-5 py-5 sm:px-6">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary/15 text-secondary-hover">
            <UserRound
              className="size-5"
              aria-hidden="true"
            />
          </span>


          <div>
            <h3 className="font-serif text-2xl font-bold">
              Datos del perfil
            </h3>


            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Elige tu nombre visible y tu identificador personal.
            </p>
          </div>
        </div>
      </header>


      {/* =================================================
          FORM
      ================================================= */}

      <form
        onSubmit={
          handleSubmit
        }
        className="space-y-5 p-5 sm:p-6"
      >
        <div className="grid gap-5 xl:grid-cols-2">
        {/* ===============================================
            DISPLAY NAME
        =============================================== */}

        <div className="min-w-0">
          <label
            htmlFor="displayName"
            className="block text-sm font-semibold"
          >
            Nombre visible
          </label>


          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Es el nombre que verá la
            comunidad en tus recetas
            y en tu perfil.
          </p>


          <div className="mt-2.5 flex items-center rounded-xl border border-border bg-page transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
            <span className="flex h-full items-center pl-4 text-muted-foreground">
              <UserRound
                className="size-4"
                aria-hidden="true"
              />
            </span>


            <input
              id="displayName"
              type="text"
              value={
                displayName
              }
              maxLength={
                120
              }
              required
              disabled={
                isSaving
              }
              onChange={(
                event,
              ) =>
                setDisplayName(
                  event
                    .target
                    .value,
                )
              }
              className="min-w-0 w-full bg-transparent px-3 py-3.5 text-base outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>


        {/* ===============================================
            USERNAME
        =============================================== */}

        <div className="min-w-0">
          <label
            htmlFor="username"
            className="block text-sm font-semibold"
          >
            Nombre de usuario
          </label>


          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Tu identificador único dentro
            de CociHub.
          </p>


          <div className="mt-2.5 flex items-center rounded-xl border border-border bg-page transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
            <span className="flex h-full items-center pl-4 text-brand">
              <AtSign
                className="size-4"
                aria-hidden="true"
              />
            </span>


            <input
              id="username"
              type="text"
              value={
                username
              }
              minLength={
                3
              }
              maxLength={
                30
              }
              required
              disabled={
                isSaving
              }
              onChange={(
                event,
              ) =>
                setUsername(
                  event
                    .target
                    .value
                    .toLowerCase(),
                )
              }
              className="min-w-0 w-full bg-transparent px-3 py-3.5 text-base outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>


          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <AtSign
              className="size-3.5"
              aria-hidden="true"
            />

            Letras minúsculas,
            números y guion bajo.
          </p>
        </div>


        </div>

        {/* ===============================================
            EMAIL
        =============================================== */}

        {email && (
          <div>
            <p className="block text-sm font-semibold">
              Correo electrónico
            </p>


            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              El correo pertenece a tu
              cuenta de acceso y no se
              modifica desde este formulario.
            </p>


            <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-border bg-page-muted/55 px-4 py-3.5">
              <Mail
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />


              <span className="min-w-0 flex-1 break-all text-base text-muted-foreground">
                {
                  email
                }
              </span>


              <LockKeyhole
                className="size-4 shrink-0 text-muted-foreground/70"
                aria-hidden="true"
              />
            </div>
            {emailChangeEnabled && (
              <Link href="/mi-cocihub/perfil/cambiar-correo" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-brand transition hover:border-brand/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
                Cambiar correo electrónico
              </Link>
            )}
          </div>
        )}


        {/* ===============================================
            STATUS MESSAGE
        =============================================== */}

        {message && (
          <p
            role="status"
            className="rounded-xl border border-brand/15 bg-brand/[0.045] px-4 py-3 text-sm leading-6 text-foreground"
          >
            {
              message
            }
          </p>
        )}


        {/* ===============================================
            SAVE
        =============================================== */}

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              setDisplayName(initialDisplayName);
              setUsername(initialUsername);
              setMessage(null);
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold transition hover:border-brand/50 hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            Descartar cambios
          </button>
          <button
            type="submit"
            disabled={
              isSaving
            }
            className="inline-flex min-w-[175px] items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-inverse shadow-sm transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Save
                className="size-4"
                aria-hidden="true"
              />
            )}


            {isSaving
              ? "Guardando..."
              : "Guardar datos"}
          </button>
        </div>
      </form>
    </section>
  );
}
