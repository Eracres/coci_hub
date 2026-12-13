/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRight, BookOpen, ChefHat, Drumstick, Fish, Apple, Leaf, Soup, CakeSlice, Globe2, Beef } from "lucide-react";
import { getRecipeCategoryHeroImage } from "@/config/recipe-category-hero-images";
import type { PublicCategorySummary } from "@/types/public-category";

type CategoryCardProps = { category: PublicCategorySummary };
function renderCategoryIcon(slug: string) {
  switch (slug) {
    case "arroces": return <Soup className="size-5" aria-hidden="true" />;
    case "aves": return <Drumstick className="size-5" aria-hidden="true" />;
    case "cerdo":
    case "carnes": return <Beef className="size-5" aria-hidden="true" />;
    case "pescados": return <Fish className="size-5" aria-hidden="true" />;
    case "frutas": return <Apple className="size-5" aria-hidden="true" />;
    case "verduras": return <Leaf className="size-5" aria-hidden="true" />;
    case "postres": return <CakeSlice className="size-5" aria-hidden="true" />;
    case "cocina-tradicional": return <ChefHat className="size-5" aria-hidden="true" />;
    default: return <BookOpen className="size-5" aria-hidden="true" />;
  }
}
const culturalSlugs = new Set([
  "cocina-mexicana", "cocina-espanola", "cocina-japonesa",
  "cocina-italiana", "cocina-francesa", "cocina-india",
]);

export function CategoryCard({ category }: CategoryCardProps) {
  const art = getRecipeCategoryHeroImage(category.slug);
  const cultural = Boolean(art) || culturalSlugs.has(category.slug);
  return (
    <article className="group h-full">
      <Link href={`/categories/${category.slug}`} className="cocihub-card cocihub-category-card">
        {cultural ? (
          <div className="cocihub-card-media">
            {art ? (
              <img src={art.src} alt={art.alt} loading="lazy" decoding="async" className="cocihub-card-photo" />
            ) : (
              <div className="cocihub-card-art-fallback">
                <Globe2 className="size-8" aria-hidden="true" />
                <span>Ilustración próximamente</span>
              </div>
            )}
          </div>
        ) : null}
        <div className="flex flex-1 flex-col p-5">
          {!cultural ? (
            <span className="cocihub-category-icon">{renderCategoryIcon(category.slug)}</span>
          ) : null}
          <h2 className="mt-3 font-serif text-2xl font-bold leading-tight text-foreground">{category.name}</h2>
          <div className="mt-3">
            <span className="cocihub-meta-count">
              {category.recipeCount === 1 ? "1 receta publicada" : `${category.recipeCount} recetas publicadas`}
            </span>
          </div>
          <div className="mt-auto pt-5">
            <div className="flex items-center justify-between gap-2 border-t border-border pt-4 text-sm font-semibold cocihub-category-action">
              <span>Explorar categoría</span><ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
