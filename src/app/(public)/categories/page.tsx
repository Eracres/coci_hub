import { TrafficPageView } from "@/components/analytics/traffic-page-view";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChefHat } from "lucide-react";
import { Container } from "@/components/layout/container";
import { CategoryIndex, type CategoryIndexSection } from "@/components/categories/category-index";
import { getCategoryPresentation } from "@/config/category-presentation";
import { normalizeRecipeCategoryName, RECIPE_CATEGORY_SECTIONS } from "@/config/recipe-category-sections";
import { getPublicCategories } from "@/services/categories/public-category-service";
import type { PublicCategorySummary } from "@/types/public-category";

export const metadata: Metadata = {
  title: "Categorías",
  description: "Explora las recetas de CociHub por origen, ingrediente y tipo de preparación.",
};

const sectionOrder = [
  { id: "origen", config: "Cocina y origen gastronómico", title: "Cocinas del mundo", jump: "Cocinas del mundo", description: "Tradiciones culinarias y sabores de otros lugares.", cultural: true },
  { id: "ingredientes", config: "Ingrediente principal", title: "Ingrediente principal", jump: "Ingredientes", description: "Encuentra ideas con los ingredientes que tienes a mano.", cultural: false },
  { id: "preparacion", config: "Tipo de preparación o formato", title: "Tipo de preparación o formato", jump: "Preparaciones", description: "Elige cómo te apetece cocinar.", cultural: false },
  { id: "estilo", config: "Estilo de cocina", title: "Estilo de cocina", jump: "Estilos", description: "Recetas que conservan la esencia de la cocina de siempre.", cultural: false },
] as const;

function CategoryIndexCard({ category, cultural }: { category: PublicCategorySummary; cultural: boolean }) {
  const { visual, iconArtwork } = getCategoryPresentation(category);
  const count = category.recipeCount;
  return (
    <Link href={`/categories/${category.slug}`} prefetch={false} className="ch-index-card group" data-cultural={cultural}>
      {iconArtwork ? (
        <span className="flex size-14 shrink-0 items-center justify-center" aria-hidden="true">
          <Image src={iconArtwork.src} width={56} height={56} alt="" unoptimized className="size-14 object-contain" />
        </span>
      ) : (
        <span className={visual.kind === "flag" ? "ch-index-flag" : "ch-index-icon"} aria-hidden="true">
          {visual.kind === "flag" ? visual.flag : <visual.icon className="size-6" aria-hidden="true" />}
        </span>
      )}
      <h4 className="font-serif font-bold text-foreground">{category.name}</h4>
      <span className="ch-index-count" data-active={count > 0}>{count === 0 ? "Aún sin recetas" : count === 1 ? "1 receta publicada" : `${count} recetas publicadas`}</span>
      <span className="ch-index-action"><span>Explorar</span><ArrowRight className="size-4 shrink-0" aria-hidden="true" /></span>
    </Link>
  );
}

export default async function CategoriesPage() {
  const categories = await getPublicCategories();
  const byName = new Map<string, PublicCategorySummary[]>();
  for (const category of categories) {
    const key = normalizeRecipeCategoryName(category.name);
    const matches = byName.get(key) ?? [];
    matches.push(category);
    byName.set(key, matches);
  }
  const assigned = new Set<string>();
  const makeCard = (category: PublicCategorySummary, cultural: boolean) => ({
    id: category.id, count: category.recipeCount,
    content: <CategoryIndexCard category={category} cultural={cultural} />,
  });
  const sections: CategoryIndexSection[] = sectionOrder.map(section => {
    const config = RECIPE_CATEGORY_SECTIONS.find(item => item.title === section.config);
    const groups = (config?.subgroups ?? []).map(group => {
      const cards = group.categoryNames.flatMap(name => (byName.get(normalizeRecipeCategoryName(name)) ?? []).filter(category => {
        if (assigned.has(category.id)) return false;
        assigned.add(category.id);
        return true;
      }).map(category => makeCard(category, section.cultural)));
      return { title: group.title, cards };
    }).filter(group => group.cards.length > 0);
    return { id: section.id, title: section.title, jump: section.jump, description: section.description, cultural: section.cultural, groups };
  });
  const unconfigured = categories.filter(category => !assigned.has(category.id));
  if (unconfigured.length > 0) {
    sections.push({ id: "otras", title: "Otras formas de explorar", jump: "Otras categorías", description: "Más categorías del recetario.", cultural: false, groups: [{ title: "Más categorías", cards: unconfigured.map(category => makeCard(category, false)) }] });
  }
  const withRecipes = categories.filter(category => category.recipeCount > 0).length;
  const cuisineCount = sections.find(section => section.id === "origen")?.groups.reduce((sum, group) => sum + group.cards.length, 0) ?? 0;
  return (
    <main>
      <TrafficPageView kind="category_index" />
      <Container className="ch-category-index py-10 md:py-14">
        <header className="ch-index-hero">
          <div className="min-w-0">
            <p className="ch-index-eyebrow">Descubre, elige, cocina</p>
            <h1 className="font-serif font-bold text-foreground">Explora por categorías</h1>
            <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">Un mundo de sabores, organizado para que encuentres lo que te apetece cocinar.</p>
          </div>
          {categories.length > 0 ? <dl className="ch-index-stats">
            <div><dt>Categorías públicas</dt><dd>{categories.length}</dd></div>
            <div><dt>Cocinas del mundo</dt><dd>{cuisineCount}</dd></div>
            <div><dt>Con recetas</dt><dd>{withRecipes}</dd></div>
          </dl> : null}
        </header>
        {categories.length > 0 ? <CategoryIndex sections={sections} /> : (
          <section className="cocihub-state-panel mt-10 px-6 py-16 text-center">
            <span className="cocihub-state-icon cocihub-feedback--empty mx-auto size-14"><ChefHat className="size-7" aria-hidden="true" /></span>
            <h2 className="mt-5 font-serif text-3xl font-bold text-foreground">Todavía no hay categorías</h2>
            <p className="mx-auto mt-4 max-w-lg leading-7 text-muted-foreground">Cuando empiece a crecer el recetario, aparecerán aquí todas las formas de explorarlo.</p>
          </section>
        )}
      </Container>
    </main>
  );
}
