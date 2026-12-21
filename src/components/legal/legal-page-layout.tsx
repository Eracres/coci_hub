import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { LegalSectionIndex } from "./legal-section-index";
import styles from "./legal-page-layout.module.css";

const documents = [
  { key: "legal-notice", href: "/legal-notice", label: "Aviso legal" },
  { key: "privacy", href: "/privacy", label: "Política de privacidad" },
  { key: "cookies", href: "/cookies", label: "Política de cookies" },
] as const;

type LegalDocument = (typeof documents)[number]["key"];

type LegalPageLayoutProps = Readonly<{
  document: LegalDocument;
  title: string;
  description: string;
  sections: readonly Readonly<{ id: string; title: string; content: ReactNode }>[];
}>;

export function LegalPageLayout({ document, title, description, sections }: LegalPageLayoutProps) {
  return (
    <main className={styles.layout} id="legal-document-top">
      <div className={styles.intro}>
        <Container>
          <div className={styles.crumb}>
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span>Información legal</span>
          </div>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>
          <nav className={styles.tabs} aria-label="Documentos legales">
            {documents.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                aria-current={item.key === document ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </Container>
      </div>
      <Container className={styles.grid}>
        <LegalSectionIndex
          title={title}
          sections={sections.map(({ id, title }) => ({ id, title }))}
        />
        <article className={styles.document} aria-label={title}>
          <div className={styles.draft} role="note">
            <strong>Borrador · pendiente de revisión</strong>
            <p>Texto actual de CociHub, aún no validado para publicación. La revisión de datos y funcionalidades se realizará antes del lanzamiento.</p>
          </div>
          {sections.map((section) => (
            <section
              className={styles.section}
              id={section.id}
              key={section.id}
              tabIndex={-1}
            >
              <h2>{section.title}</h2>
              {section.content}
            </section>
          ))}
          <div className={styles.bottom}>
            <a className={styles.topLink} href="#legal-document-top">↑ Volver arriba</a>
            <nav aria-label="Otros documentos legales">
              {documents.filter((item) => item.key !== document).map((item) => (
                <Link key={item.key} href={item.href}>
                  {item.label}<ArrowRight size={14} aria-hidden="true" />
                </Link>
              ))}
            </nav>
          </div>
        </article>
      </Container>
    </main>
  );
}
