import type { PublicCategorySummary } from "@/types/public-category";

export type CuisineArtwork = {
  slug: string;
  title: string;
  description: string;
  alt: string;
  panorama: string;
  thumbnail: string;
};

export type CuisineSlide = CuisineArtwork & { href: string };

// CH-ART-001 / CH-ART-002. Public editorial assets only.
export const CUISINE_ARTWORK: readonly CuisineArtwork[] = [
  {
    "slug": "cocina-mexicana",
    "title": "Cocina mexicana",
    "description": "Tacos al pastor y los colores de México.",
    "alt": "Pintura al óleo: Tacos al pastor y guacamole ante una plaza mexicana.",
    "panorama": "/cuisine-art/cocina-mexicana/cocina-mexicana-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-mexicana/cocina-mexicana-etiqueta.webp"
  },
  {
    "slug": "cocina-espanola",
    "title": "Cocina española",
    "description": "Paella y tradición mediterránea.",
    "alt": "Pintura al óleo: Paella de marisco, aceite de oliva y paisaje español.",
    "panorama": "/cuisine-art/cocina-espanola/cocina-espanola-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-espanola/cocina-espanola-etiqueta.webp"
  },
  {
    "slug": "cocina-japonesa",
    "title": "Cocina japonesa",
    "description": "Ramen entre las luces de Dotonbori.",
    "alt": "Pintura al óleo: Ramen, sake y las luces de Dotonbori.",
    "panorama": "/cuisine-art/cocina-japonesa/cocina-japonesa-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-japonesa/cocina-japonesa-etiqueta.webp"
  },
  {
    "slug": "cocina-italiana",
    "title": "Cocina italiana",
    "description": "Pasta y paisajes de la costa de Amalfi.",
    "alt": "Pintura al óleo: Pasta con tomate y albahaca en la costa italiana.",
    "panorama": "/cuisine-art/cocina-italiana/cocina-italiana-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-italiana/cocina-italiana-etiqueta.webp"
  },
  {
    "slug": "cocina-francesa",
    "title": "Cocina francesa",
    "description": "Cocina francesa junto al Sena.",
    "alt": "Pintura al óleo: Coq au vin en una terraza parisina.",
    "panorama": "/cuisine-art/cocina-francesa/cocina-francesa-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-francesa/cocina-francesa-etiqueta.webp"
  },
  {
    "slug": "cocina-griega",
    "title": "Cocina griega",
    "description": "Sabores mediterráneos de Santorini.",
    "alt": "Pintura al óleo: Ensalada griega y el paisaje de Santorini.",
    "panorama": "/cuisine-art/cocina-griega/cocina-griega-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-griega/cocina-griega-etiqueta.webp"
  },
  {
    "slug": "cocina-india",
    "title": "Cocina india",
    "description": "Curry, naan y especias junto al Taj Mahal.",
    "alt": "Pintura al óleo: Curry, naan y el Taj Mahal.",
    "panorama": "/cuisine-art/cocina-india/cocina-india-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-india/cocina-india-etiqueta.webp"
  },
  {
    "slug": "cocina-marroqui",
    "title": "Cocina marroquí",
    "description": "Tajín y aromas de Marrakech.",
    "alt": "Pintura al óleo: Tajín de pollo y los zocos de Marrakech.",
    "panorama": "/cuisine-art/cocina-marroqui/cocina-marroqui-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-marroqui/cocina-marroqui-etiqueta.webp"
  },
  {
    "slug": "cocina-turca",
    "title": "Cocina turca",
    "description": "Kebab y sabores del Bósforo.",
    "alt": "Pintura al óleo: Kebab, pide y el Bósforo al atardecer.",
    "panorama": "/cuisine-art/cocina-turca/cocina-turca-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-turca/cocina-turca-etiqueta.webp"
  },
  {
    "slug": "cocina-coreana",
    "title": "Cocina coreana",
    "description": "Bibimbap y el atardecer de Seúl.",
    "alt": "Pintura al óleo: Bibimbap, kimchi y un palacio de Seúl.",
    "panorama": "/cuisine-art/cocina-coreana/cocina-coreana-panoramica.webp",
    "thumbnail": "/cuisine-art/cocina-coreana/cocina-coreana-etiqueta.webp"
  }
];

export function getHomeCuisineSlides(categories: PublicCategorySummary[]): CuisineSlide[] {
  const available = new Map(categories.map(category => [category.slug, category.name]));
  const slides = CUISINE_ARTWORK.flatMap(art => {
    const name = available.get(art.slug);
    return name === undefined ? [] : [{ ...art, title: name, href: `/categories/${art.slug}` }];
  });
  // Do not invent category routes when a public category is missing.
  return slides.length ? slides : [{
    slug: "world-cuisines",
    title: "Cocinas del mundo",
    description: "Descubre sabores y tradiciones de distintas cocinas.",
    alt: "Pintura al óleo de un molcajete con guacamole, chile y lima.",
    panorama: "/category-heroes/cocina-mexicana.webp",
    thumbnail: "/category-heroes/cocina-mexicana.webp",
    href: "/categories",
  }];
}
