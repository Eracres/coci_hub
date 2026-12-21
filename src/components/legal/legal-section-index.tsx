"use client";

import { useEffect, useState } from "react";
import styles from "./legal-page-layout.module.css";

type LegalSectionIndexProps = Readonly<{
  title: string;
  sections: readonly Readonly<{ id: string; title: string }>[];
}>;

export function LegalSectionIndex({ title, sections }: LegalSectionIndexProps) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let frame: number | null = null;
    const elements = sections
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    const update = () => {
      frame = null;
      if (elements.length === 0) return;
      const offset = parseFloat(window.getComputedStyle(elements[0]).scrollMarginTop) || 112;
      let selected = elements[0];
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= offset + 8) selected = element;
      }
      // A short final section may not reach the sticky-header offset.
      const last = elements[elements.length - 1];
      if (last.getBoundingClientRect().bottom <= window.innerHeight) selected = last;
      setActive(selected.id);
    };

    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    // Recalculate after layout changes from fonts or responsive content.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    if (elements[0]?.parentElement) observer?.observe(elements[0].parentElement);

    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [sections]);

  return (
    <aside className={styles.index}>
      <nav aria-label={`Índice de ${title}`}>
        <h2>En este documento</h2>
        <ol>
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={active === section.id ? "location" : undefined}
              >
                {section.title}
              </a>
            </li>
          ))}
        </ol>
        <a className={styles.topLink} href="#legal-document-top">↑ Volver arriba</a>
      </nav>
    </aside>
  );
}
