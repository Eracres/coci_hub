import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeSelector } from "@/components/layout/theme-selector";

const AUTH_ARTWORK = {
  "mediterranean-table": { src: "/auth/mediterranean-still-life.webp", alt: "Bodegón al óleo con tomates, aceite de oliva, ajo y hierbas frescas", position: "object-[72%_55%]" },
  "traditional-stove": { src: "/auth/traditional-stove.webp", alt: "Fogones tradicionales al óleo, con cazuelas de cobre y fuego de leña", position: "object-[83%_55%]" },
  "herbs-and-garden": { src: "/auth/herbs-and-garden.webp", alt: "Huerto al óleo con macetas, hierbas aromáticas y verduras", position: "object-[82%_60%]" },
  "artisan-bakery": { src: "/auth/artisan-bakery.webp", alt: "Pan artesanal al óleo, con harina y espigas de trigo", position: "object-[78%_62%]" },
  "rustic-pantry": { src: "/auth/rustic-pantry.webp", alt: "Despensa al óleo con tarros y conservas caseras", position: "object-[82%_52%]" },
  "mexican-kitchen": { src: "/auth/mexican-kitchen.webp", alt: "Cocina mexicana al óleo con molcajete, tortillas y maíz", position: "object-[78%_57%]" },
} as const;

type AuthArtwork = keyof typeof AUTH_ARTWORK;

type AuthEditorialShellProps = {
  artwork?: AuthArtwork;
  title: string;
  description: string;
  storyTitle: string;
  storyDescription: string;
  children: ReactNode;
  headingIcon?: ReactNode;
  backLink?: boolean;
};

export function AuthEditorialShell({
  title,
  description,
  storyTitle,
  storyDescription,
  children,
  headingIcon,
  backLink = true,
  artwork = "mediterranean-table",
}: AuthEditorialShellProps) {
  const illustration = AUTH_ARTWORK[artwork];
  return (
    <div className="min-h-screen bg-page text-foreground">
      <header className="border-b border-border bg-page">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-8 lg:px-12">
          {backLink ? (
            <Link href="/" aria-label="Ir al inicio de CociHub" className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-brand">
              <Image src="/brand/cocihub-mark.webp" alt="" width={46} height={46} priority className="size-10 object-contain sm:size-12" />
              <span>
                <span className="block font-serif text-2xl font-bold leading-none">Coci<span className="text-brand-hover">Hub</span></span>
                <span className="mt-1 hidden text-[10px] font-semibold tracking-widest text-muted-foreground sm:block">RECETAS · COCINA · COMUNIDAD</span>
              </span>
            </Link>
          ) : (
            <div className="inline-flex items-center gap-2">
              <Image src="/brand/cocihub-mark.webp" alt="" width={46} height={46} priority className="size-10 object-contain sm:size-12" />
              <span className="font-serif text-2xl font-bold">Coci<span className="text-brand-hover">Hub</span></span>
            </div>
          )}
          <div className="flex items-center gap-3 sm:gap-6">
            {backLink && (
              <Link href="/" aria-label="Volver a CociHub" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand">
                <ArrowLeft aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Volver a CociHub</span>
              </Link>
            )}
            <ThemeSelector />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-8 lg:py-12">
        <section className="grid overflow-hidden rounded-3xl border border-border bg-surface shadow-sm md:grid-cols-[minmax(0,42fr)_minmax(0,58fr)]">
          <aside className="order-2 flex min-w-0 flex-col bg-[#332c22] text-[#fff4e5] md:order-1">
            <div className="relative min-h-[145px] overflow-hidden md:min-h-[300px] md:flex-1">
              <Image src={illustration.src} alt={illustration.alt} fill sizes="(max-width: 767px) 100vw, 480px" className={`object-cover ${illustration.position}`} />
            </div>
            <div className="bg-linear-to-br from-[#3b3024] to-[#2c261e] p-6 sm:p-8 lg:p-9">
              <span aria-hidden="true" className="mb-4 hidden h-0.5 w-10 rounded-full bg-[#eda180] md:block" />
              <h2 className="font-serif text-2xl font-bold leading-tight lg:text-3xl">{storyTitle}</h2>
              <p className="mt-3 text-sm leading-6 text-[#e3d2bc]">{storyDescription}</p>
            </div>
          </aside>
          <div className="order-1 flex min-w-0 flex-col justify-center px-5 py-7 sm:px-9 md:order-2 lg:px-12 lg:py-9">
            <div className="mx-auto w-full max-w-[520px]">
              {headingIcon}
              <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
              <div className="mt-5">{children}</div>
            </div>
          </div>
        </section>
        <p className="mt-6 text-center font-serif text-sm italic text-muted-foreground">
          Comer es un placer, cocinar un privilegio, enseñar una responsabilidad.
        </p>
      </main>
    </div>
  );
}
