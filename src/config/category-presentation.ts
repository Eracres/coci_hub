import { CUISINE_ARTWORK } from "@/config/cuisine-art";
import { normalizeRecipeCategoryName } from "@/config/recipe-category-sections";
import { getRecipeCategoryVisual } from "@/config/recipe-category-icons";
import { getRecipeCategoryHeroImage } from "@/config/recipe-category-hero-images";
import type { PublicCategorySummary } from "@/types/public-category";

export type CategoryIconArtwork = {
  src: `/category-icons/${string}.webp`;
};

// Only explicitly accepted, installed static artwork belongs in this registry.
// Keys follow the normalized names in the configured category taxonomy.
const CATEGORY_ICON_ARTWORK: Readonly<Partial<Record<string, CategoryIconArtwork>>> = {
  "arroces": { src: "/category-icons/arroces.webp" },
  "aves": { src: "/category-icons/aves.webp" },
  "bebidas": { src: "/category-icons/bebidas.webp" },
  "bocadillos y sandwiches": { src: "/category-icons/bocadillos-y-sandwiches.webp" },
  "carnes": { src: "/category-icons/carnes.webp" },
  "cerdo": { src: "/category-icons/cerdo.webp" },
  "cocina tradicional": { src: "/category-icons/cocina-tradicional.webp" },
  "conservas y encurtidos": { src: "/category-icons/conservas-y-encurtidos.webp" },
  "croquetas y frituras": { src: "/category-icons/croquetas-y-frituras.webp" },
  "empanadas": { src: "/category-icons/empanadas.webp" },
  "ensaladas": { src: "/category-icons/ensaladas.webp" },
  "frutas": { src: "/category-icons/frutas.webp" },
  "frutos secos": { src: "/category-icons/frutos-secos.webp" },
  "galletas y dulces": { src: "/category-icons/galletas-y-dulces.webp" },
  "guisos y estofados": { src: "/category-icons/guisos-y-estofados.webp" },
  "helados y postres frios": { src: "/category-icons/helados-y-postres-frios.webp" },
  "huevos": { src: "/category-icons/huevos.webp" },
  "legumbres": { src: "/category-icons/legumbres.webp" },
  "mariscos": { src: "/category-icons/mariscos.webp" },
  "panes y masas": { src: "/category-icons/panes-y-masas.webp" },
  "pasta": { src: "/category-icons/pasta.webp" },
  "patatas": { src: "/category-icons/patatas.webp" },
  "pescados": { src: "/category-icons/pescados.webp" },
  "pizzas": { src: "/category-icons/pizzas.webp" },
  "platos de cuchara": { src: "/category-icons/platos-de-cuchara.webp" },
  "quesos y lacteos": { src: "/category-icons/quesos-y-lacteos.webp" },
  "salsas": { src: "/category-icons/salsas.webp" },
  "setas y hongos": { src: "/category-icons/setas-y-hongos.webp" },
  "sopas y cremas": { src: "/category-icons/sopas-y-cremas.webp" },
  "tartas y pasteles": { src: "/category-icons/tartas-y-pasteles.webp" },
  "verduras y hortalizas": { src: "/category-icons/verduras-y-hortalizas.webp" },
};

export function getCategoryPresentation(
  category: Pick<PublicCategorySummary, "name" | "slug">,
  sectionTitle?: string | null,
) {
  const visual = getRecipeCategoryVisual(category.name);
  const cuisineArtwork = CUISINE_ARTWORK.find(art => art.slug === category.slug) ?? null;
  const iconKey = normalizeRecipeCategoryName(category.name);
  const iconArtwork = visual.kind !== "flag" && !cuisineArtwork
    && Object.prototype.hasOwnProperty.call(CATEGORY_ICON_ARTWORK, iconKey)
    ? CATEGORY_ICON_ARTWORK[iconKey] ?? null
    : null;

  const legacyHero = getRecipeCategoryHeroImage(category.slug, sectionTitle);
  const culturalHero = cuisineArtwork
    ? { src: cuisineArtwork.panorama, alt: cuisineArtwork.alt }
    : null;

  return {
    visual,
    cuisineArtwork,
    iconArtwork,
    legacyHero,
    // Keep the approved original Mexican hero; otherwise use the registered panorama.
    // No artwork means the detail page retains its existing recipe-image/icon fallback.
    hero: legacyHero ?? culturalHero,
  };
}
