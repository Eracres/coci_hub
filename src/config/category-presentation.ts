import { CUISINE_ARTWORK } from "@/config/cuisine-art";
import { getRecipeCategoryVisual } from "@/config/recipe-category-icons";
import { getRecipeCategoryHeroImage } from "@/config/recipe-category-hero-images";
import type { PublicCategorySummary } from "@/types/public-category";

export type CategoryIconArtwork = {
  src: `/category-icons/${string}.webp`;
};

// Only explicitly accepted, installed static artwork belongs in this registry.
// An empty registry intentionally keeps the existing visual appearance.
const CATEGORY_ICON_ARTWORK: Readonly<Partial<Record<string, CategoryIconArtwork>>> = {};

export function getCategoryPresentation(
  category: Pick<PublicCategorySummary, "name" | "slug">,
  sectionTitle?: string | null,
) {
  const visual = getRecipeCategoryVisual(category.name);
  const cuisineArtwork = CUISINE_ARTWORK.find(art => art.slug === category.slug) ?? null;
  const iconArtwork = visual.kind !== "flag" && !cuisineArtwork
    && Object.prototype.hasOwnProperty.call(CATEGORY_ICON_ARTWORK, category.slug)
    ? CATEGORY_ICON_ARTWORK[category.slug] ?? null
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
