import Image from "next/image";
import Link from "next/link";

import { Container } from "@/components/layout/container";

export function PublicFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="cocihub-footer">
      <Container className="py-10 md:py-12">
        <div className="cocihub-footer-grid">
          <div className="cocihub-footer-brand">
            <Link href="/" className="cocihub-footer-wordmark" aria-label="CociHub, inicio">
              <Image src="/brand/cocihub-mark.webp" alt="" width={48} height={48} className="size-12 object-contain" />
              <span className="font-serif text-[1.65rem] font-bold leading-none tracking-tight">
                Coci<span className="cocihub-footer-accent">Hub</span>
              </span>
            </Link>
            <p className="cocihub-footer-description">
              Un espacio para guardar, cocinar, compartir y disfrutar las recetas que merecen seguir pasando de una cocina a otra.
            </p>
            <p className="cocihub-footer-motto font-serif italic">
              Comer es un placer, cocinar un privilegio, enseñar una responsabilidad.
            </p>
          </div>
          <div>
            <h2 className="cocihub-footer-heading">Explorar</h2>
            <nav className="cocihub-footer-links" aria-label="Navegación del pie">
              <Link href="/">Inicio</Link>
              <Link href="/recipes">Recetas</Link>
              <Link href="/categories">Categorías</Link>
              <Link href="/about">Sobre CociHub</Link>
            </nav>
          </div>
          <div>
            <h2 className="cocihub-footer-heading">Legal</h2>
            <nav className="cocihub-footer-links" aria-label="Información legal">
              <Link href="/legal-notice">Aviso legal</Link>
              <Link href="/privacy">Privacidad</Link>
              <Link href="/cookies">Cookies</Link>
            </nav>
          </div>
        </div>
        <div className="cocihub-footer-bottom">
          <p>© {currentYear} CociHub. Todos los derechos reservados.</p>
          <p>Hecho para cocinar, conservar y compartir.</p>
        </div>
      </Container>
    </footer>
  );
}
