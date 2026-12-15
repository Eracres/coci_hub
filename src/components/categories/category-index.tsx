"use client";

import { useState, type ReactNode } from "react";

export type CategoryIndexSection = {
  id: string;
  title: string;
  jump: string;
  description: string;
  cultural: boolean;
  groups: { title: string; cards: { id: string; count: number; content: ReactNode }[] }[];
};

export function CategoryIndex({ sections }: { sections: CategoryIndexSection[] }) {
  const [onlyWithRecipes, setOnlyWithRecipes] = useState(false);
  const visible = sections.map(section => ({ ...section, groups: section.groups.map(group => ({ ...group, cards: group.cards.filter(card => !onlyWithRecipes || card.count > 0) })).filter(group => group.cards.length > 0) }));
  const total = visible.reduce((sum, section) => sum + section.groups.reduce((n, group) => n + group.cards.length, 0), 0);
  return (
    <>
      <nav className="ch-index-jumps" aria-label="Ir a una sección de categorías">
        {sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.jump}</a>)}
      </nav>
      <div className="ch-index-tools">
        <label className="ch-index-filter"><input type="checkbox" checked={onlyWithRecipes} onChange={event => setOnlyWithRecipes(event.currentTarget.checked)} /> Solo categorías con recetas</label>
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">{total} {total === 1 ? "categoría visible" : "categorías visibles"}</p>
      </div>
      {visible.map(section => {
        const count = section.groups.reduce((sum, group) => sum + group.cards.length, 0);
        return <section key={section.id} id={section.id} className="ch-index-section" aria-labelledby={`${section.id}-heading`}>
          <div className="ch-index-section-heading"><h2 id={`${section.id}-heading`} className="font-serif font-bold text-foreground">{section.title}</h2><span className="text-sm text-muted-foreground">{count} {count === 1 ? "categoría" : "categorías"}</span></div>
          <p className="mt-2 text-muted-foreground">{section.description}</p>
          {section.groups.map(group => <div key={group.title} className="ch-index-group">
            <h3 className="ch-index-group-heading font-serif font-bold text-foreground">{group.title}</h3>
            <div className="ch-index-grid" data-cultural={section.cultural}>{group.cards.map(card => <div key={card.id} className="min-w-0">{card.content}</div>)}</div>
          </div>)}
          {count === 0 ? <p className="ch-index-empty">{onlyWithRecipes ? "No hay categorías con recetas en esta sección." : "Todavía no hay categorías en esta sección."}</p> : null}
        </section>;
      })}
    </>
  );
}
