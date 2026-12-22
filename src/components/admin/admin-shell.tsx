"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  Activity, ArrowLeft, BookOpen, ChefHat, CircleUserRound, LayoutDashboard,
  LogOut, Menu, MessageCircle, Tags, Users, X,
} from "lucide-react";
import { ThemeSelector } from "@/components/layout/theme-selector";
import { logout } from "@/app/admin/actions";

const groups = [
  { label: "Centro de control", items: [
    { label: "Resumen", href: "/admin", icon: LayoutDashboard },
    { label: "Analítica web", href: "/admin#analitica", icon: Activity },
    { label: "Comunidad", href: "/admin#comunidad", icon: Users },
  ] },
  { label: "Contenido", items: [
    { label: "Recetas", href: "/admin/recipes", icon: ChefHat },
    { label: "Categorías", href: "/admin/categories", icon: BookOpen },
    { label: "Ingredientes", href: "/admin/ingredients", icon: Tags },
    { label: "Comentarios", href: "/admin/comments", icon: MessageCircle },
  ] },
  { label: "Operaciones", items: [
    { label: "Estado de servicios", href: "/admin#servicios", icon: Activity },
    { label: "Actividad reciente", href: "/admin#actividad", icon: BookOpen },
  ] },
];

function currentPage(path: string) {
  if (path === "/admin") return "Resumen";
  if (path.startsWith("/admin/recipes")) return "Recetas";
  if (path === "/admin/categories") return "Categorías";
  if (path === "/admin/ingredients") return "Ingredientes";
  if (path === "/admin/comments") return "Comentarios";
  return "Administración";
}

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setMenuOpen(false);

  const handleMenuEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (!menuOpen || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    closeMenu();
    menuButtonRef.current?.focus();
  };

  const navigation = (
    <>
      {groups.map((group) => (
        <div key={group.label} className="mb-5">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#cbbbae]">{group.label}</p>
          <div className="space-y-1">
            {group.items.map(({ label, href, icon: Icon }) => {
              const active = !href.includes("#") && (href === "/admin" ? path === href : path === href || path.startsWith(href + "/"));
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  onClick={closeMenu}
                  aria-current={active ? "page" : undefined}
                  style={{ color: "#ffffff" }}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium leading-tight outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#f4d0b8] ${active ? "bg-[#a64630]" : "hover:bg-[#4b3b31]"}`}
                >
                  <Icon size={18} aria-hidden="true" className="shrink-0" />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      <div className="mt-auto border-t border-[#59493d] pt-3">
        <Link href="/" prefetch={false} onClick={closeMenu} style={{ color: "#ffffff" }} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-[#4b3b31] focus-visible:outline-2 focus-visible:outline-[#f4d0b8]">
          <ArrowLeft size={18} aria-hidden="true" /> Volver a CociHub
        </Link>
        <form action={logout}>
          <button type="submit" style={{ color: "#ffffff" }} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-[#4b3b31] focus-visible:outline-2 focus-visible:outline-[#f4d0b8]">
            <LogOut size={18} aria-hidden="true" /> Cerrar sesión
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-page-muted xl:grid xl:grid-cols-[244px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-[#302821] p-4 xl:flex" aria-label="Navegación administrativa">
        <Link href="/admin" prefetch={false} className="mb-7 flex items-center gap-3 rounded-lg px-2 py-2 focus-visible:outline-2 focus-visible:outline-[#f4d0b8]">
          <Image src="/brand/cocihub-mark.webp" alt="" width={44} height={44} className="size-11 object-contain" />
          <div><p className="font-serif text-2xl font-bold leading-none text-[#fff4e8]">Coci<span className="text-[#efaa91]">Hub</span></p><p className="mt-1 text-[10px] uppercase tracking-[0.13em] text-[#cbbbae]">Administración</p></div>
        </Link>
        <nav className="flex flex-1 flex-col" aria-label="Módulos de administración">{navigation}</nav>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-border bg-surface">
          <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6">
            <button ref={menuButtonRef} type="button" onKeyDown={handleMenuEscape} className="grid size-11 shrink-0 place-items-center rounded-lg border border-border text-foreground xl:hidden" onClick={() => setMenuOpen((value) => !value)} aria-label={menuOpen ? "Cerrar menú administrativo" : "Abrir menú administrativo"} aria-expanded={menuOpen} aria-controls="admin-mobile-navigation">
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
            <Link href="/admin" prefetch={false} className="flex shrink-0 items-center gap-2 xl:hidden">
              <Image src="/brand/cocihub-mark.webp" alt="CociHub" width={32} height={32} className="size-8 object-contain" />
            </Link>
            <p className="hidden min-w-0 flex-1 truncate text-sm text-muted-foreground sm:block">Administración / <span className="font-semibold text-foreground">{currentPage(path)}</span></p>
            <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
              <ThemeSelector />
              <span className="grid size-10 place-items-center rounded-full border border-border bg-page-muted text-foreground"><CircleUserRound size={20} aria-hidden="true" /></span>
              <span className="hidden text-sm font-semibold text-foreground sm:block">Administrador</span>
            </div>
          </div>
          <nav id="admin-mobile-navigation" aria-label="Menú administrativo móvil" hidden={!menuOpen} className="max-h-[70dvh] overflow-y-auto bg-[#302821] px-4 py-4 xl:hidden" onKeyDown={handleMenuEscape}>
            {navigation}
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}
