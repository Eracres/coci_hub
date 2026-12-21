import { TrafficPageView } from "@/components/analytics/traffic-page-view";
import Link from "next/link";
import Image from "next/image";
import { HomeCuisineCarousel } from "@/components/layout/home-cuisine-carousel";
import { getHomeCuisineSlides } from "@/config/cuisine-art";

import {
  ArrowRight,
  BookOpen,
  ChefHat,
  Clock3,
  Grid2X2,
  UsersRound,
  Star,
  Users,
} from "lucide-react";

import {
  CategoryCard,
} from "@/components/categories/category-card";

import {
  Container,
} from "@/components/layout/container";

import {
  RecipeCard,
} from "@/components/recipes/recipe-card";

import {
  RecipeSearchAutocomplete,
} from "@/components/recipes/recipe-search-autocomplete";

import {
  getPublicCategories,
} from "@/services/categories/public-category-service";

import {
  getPublicHomeRecipeSelection,
} from "@/services/recipes/public-home-recipe-service";


export default async function HomePage() {
  const [selection, categories] = await Promise.all([
    getPublicHomeRecipeSelection(),
    getPublicCategories(),
  ]);

  const {
    featured: featuredRecipes,
    latest: latestRecipes,
    total: publishedRecipeCount,
  } = selection;


  const cuisineSlides = getHomeCuisineSlides(categories);

  const categoryBySlug = new Map(categories.map(category => [category.slug, category]));
  const featuredCuisines = cuisineSlides.flatMap(slide => {
    const category = categoryBySlug.get(slide.slug);
    return category ? [{ ...slide, recipeCount: category.recipeCount }] : [];
  }).slice(0, 6);
  const featuredCuisineSlugs = new Set(featuredCuisines.map(cuisine => cuisine.slug));

  const activeCategories =
    categories.filter(
      (
        category,
      ) =>
        category.recipeCount >
        0,
    );


  const visibleCategories = activeCategories
    .filter(category => !featuredCuisineSlugs.has(category.slug))
    .slice(0, 6);


  const hasRecipes =
    publishedRecipeCount >
    0;


  return (
    <main className="overflow-hidden">
      <TrafficPageView kind="home" />

      {/* ===================================================
          HERO
      =================================================== */}

      <section className="cocihub-home-hero border-b border-border bg-page">
        <Container className="cocihub-home-hero-container py-8 md:py-10 lg:py-12">
          <div className="cocihub-home-hero-grid">
            <div className="cocihub-home-hero-copy">
              <h1 className="cocihub-home-hero-brand font-serif font-bold text-foreground">
                Coci<span>Hub</span>
              </h1>
              <p className="cocihub-home-hero-title font-serif font-bold text-foreground">
                El mundo se cocina <span>contigo.</span>
              </p>
              <p className="cocihub-home-hero-lead text-muted-foreground">
                Descubre recetas caseras que inspiren tu cocina.
              </p>
            </div>
            <HomeCuisineCarousel key={cuisineSlides.map(slide => slide.slug).join("|")} slides={cuisineSlides} />
          </div>
          <div className="cocihub-home-hero-actions">
              <div className="cocihub-home-hero-search">
                <RecipeSearchAutocomplete />
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link href="/recipes" className="cocihub-button cocihub-button--primary cocihub-button--lg">
                  Explorar recetas <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link href="/categories" className="cocihub-button cocihub-button--secondary cocihub-button--lg">
                  <BookOpen className="size-4" aria-hidden="true" /> Ver categorías
                </Link>
              </div>
          </div>

          {/* =================================================
              FEATURE CARDS
          ================================================= */}

          <div className="mx-auto mt-12 grid max-w-6xl gap-4 md:grid-cols-3">

            <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface/90 p-5 text-left shadow-sm">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                <BookOpen
                  className="size-5"
                  aria-hidden="true"
                />
              </span>

              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Recetas claras
                </h2>

                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Ingredientes y pasos ordenados para cocinar sin perderte.
                </p>
              </div>
            </div>


            <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface/90 p-5 text-left shadow-sm">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary/20 text-secondary-hover">
                <Grid2X2
                  className="size-5"
                  aria-hidden="true"
                />
              </span>

              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Categorías útiles
                </h2>

                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Encuentra fácilmente recetas según tus gustos y el momento.
                </p>
              </div>
            </div>


            <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface/90 p-5 text-left shadow-sm">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/20 text-warning">
                <UsersRound
                  className="size-5"
                  aria-hidden="true"
                />
              </span>

              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Comunidad activa
                </h2>

                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Comparte tus recetas, comenta y aprende de otras personas.
                </p>
              </div>
            </div>

          </div>


          {/* =================================================
              REAL STATS
          ================================================= */}

          <div className="mx-auto mt-8 grid max-w-6xl overflow-hidden rounded-2xl border border-secondary/20 bg-secondary/10 md:grid-cols-3">

            <div className="flex items-center justify-center gap-4 px-6 py-5">
              <ChefHat
                className="size-5 shrink-0 text-secondary-hover"
                aria-hidden="true"
              />

              <div className="text-left">
                <p className="font-serif text-2xl font-bold text-foreground">
                  {
                    publishedRecipeCount
                  }
                </p>

                <p className="text-xs text-muted-foreground">
                  {publishedRecipeCount ===
                  1
                    ? "receta publicada"
                    : "recetas publicadas"}
                </p>
              </div>
            </div>


            <div className="border-t border-secondary/20 md:border-l md:border-t-0">
              <div className="flex items-center justify-center gap-4 px-6 py-5">
                <Grid2X2
                  className="size-5 shrink-0 text-secondary-hover"
                  aria-hidden="true"
                />

                <div className="text-left">
                  <p className="font-serif text-2xl font-bold text-foreground">
                    {
                      activeCategories.length
                    }
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {activeCategories.length ===
                    1
                      ? "categoría activa"
                      : "categorías activas"}
                  </p>
                </div>
              </div>
            </div>


            <div className="border-t border-secondary/20 md:border-l md:border-t-0">
              <div className="flex items-center justify-center gap-4 px-6 py-5">
                <UsersRound
                  className="size-5 shrink-0 text-secondary-hover"
                  aria-hidden="true"
                />

                <div className="text-left">
                  <p className="font-serif text-xl font-bold text-foreground">
                    Comunidad
                  </p>

                  <p className="text-xs text-muted-foreground">
                    abierta para compartir
                  </p>
                </div>
              </div>
            </div>

          </div>

        </Container>
      </section>


      {/* ===================================================
          FEATURED RECIPES
      =================================================== */}

      {featuredRecipes.length >
      0 ? (
        <section className="cocihub-home-editorial bg-surface py-16 md:py-20" aria-labelledby="home-featured-heading">
          <Container className="cocihub-home-editorial-container">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand">
                  Selección CociHub
                </p>

                <h2 id="home-featured-heading" className="mt-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
                  Recetas destacadas
                </h2>

                <p className="mt-3 leading-7 text-muted-foreground">
                  Una selección de recetas que merece la pena tener siempre a mano.
                </p>
              </div>


              <Link
                href="/recipes"
                className="cocihub-button cocihub-button--outline cocihub-button--md"
              >
                Ver todas

                <ArrowRight
                  className="size-4"
                  aria-hidden="true"
                />
              </Link>
            </div>


            {featuredRecipes.slice(0, 1).map(recipe => (
              <article key={recipe.id} className="mt-8 min-w-0">
                <Link href={`/recipes/${recipe.slug}`} className="cocihub-home-spotlight group">
                  <div className="cocihub-home-spotlight-media">
                    {recipe.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- Preserve the existing protected recipe image URL contract.
                      <img src={recipe.imageUrl} alt="" loading="lazy" decoding="async" className="cocihub-home-spotlight-photo" />
                    ) : (
                      <div className="cocihub-home-spotlight-empty">
                        <ChefHat className="size-9" aria-hidden="true" />
                        <span>Imagen no disponible</span>
                      </div>
                    )}
                  </div>
                  <div className="cocihub-home-spotlight-copy">
                    {recipe.featured ? (
                      <span className="cocihub-home-spotlight-distinction"><Star className="size-4 fill-current" aria-hidden="true" /> Destacada</span>
                    ) : null}
                    <h3 className="font-serif font-bold text-foreground">{recipe.title}</h3>
                    {recipe.shortDescription ? <p className="leading-7 text-muted-foreground">{recipe.shortDescription}</p> : null}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                      {recipe.totalMinutes > 0 ? <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4 cocihub-meta-icon" aria-hidden="true" />{recipe.totalMinutes} min</span> : null}
                      {recipe.baseServings ? <span className="inline-flex items-center gap-1.5"><Users className="size-4 cocihub-meta-icon" aria-hidden="true" />{recipe.baseServings} {recipe.baseServings === 1 ? "ración" : "raciones"}</span> : null}
                      {recipe.difficulty ? <span className="cocihub-card-difficulty" data-difficulty={recipe.difficulty}>{({ easy: "Fácil", medium: "Media", hard: "Difícil" })[recipe.difficulty]}</span> : null}
                    </div>
                    <div className="cocihub-home-spotlight-action"><span>Ver receta</span><ArrowRight className="size-4" aria-hidden="true" /></div>
                  </div>
                </Link>
              </article>
            ))}
            {featuredRecipes.length > 1 ? (
              <div className="cocihub-home-editorial-grid mt-6" data-count={featuredRecipes.length - 1}>
                {featuredRecipes.slice(1).map(recipe => <RecipeCard key={recipe.id} recipe={recipe} />)}
              </div>
            ) : null}
          </Container>
        </section>
      ) : null}


      {/* ===================================================
          WORLD CUISINES — CH-ART-001 / CH-ART-002
      =================================================== */}
      {featuredCuisines.length > 0 ? (
        <section className="cocihub-home-cuisines border-y border-border bg-page py-16 md:py-20" aria-labelledby="home-cuisines-heading">
          <Container className="cocihub-home-cuisines-container">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-3xl">
                <p className="cocihub-home-cuisines-eyebrow text-sm font-semibold uppercase tracking-[0.12em]">
                  Descubre el mundo a través de su gastronomía
                </p>
                <h2 id="home-cuisines-heading" className="mt-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
                  Cocinas del mundo
                </h2>
                <p className="mt-3 leading-7 text-muted-foreground">
                  Un viaje de sabores, culturas y tradiciones sin salir de tu cocina.
                </p>
              </div>
              <Link href="/categories" className="cocihub-button cocihub-button--outline cocihub-button--md">
                Ver todas las cocinas <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="cocihub-home-cuisines-grid mt-8">
              {featuredCuisines.map(cuisine => (
                <article key={cuisine.slug} className="h-full min-w-0">
                  <Link href={cuisine.href} prefetch={false} className="cocihub-home-cuisine-card">
                    <div className="cocihub-home-cuisine-media">
                      <Image src={cuisine.thumbnail} alt="" width={800} height={600} unoptimized loading="lazy" decoding="async" className="cocihub-home-cuisine-image" />
                    </div>
                    <div className="cocihub-home-cuisine-body">
                      <h3 className="font-serif text-2xl font-bold leading-tight text-foreground">{cuisine.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {cuisine.recipeCount === 1 ? "1 receta publicada" : `${cuisine.recipeCount} recetas publicadas`}
                      </p>
                      <div className="cocihub-home-cuisine-action text-sm font-semibold">
                        <span>Explorar categoría</span><ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </Container>
        </section>
      ) : null}


      {/* ===================================================
          CATEGORIES
      =================================================== */}

      {visibleCategories.length >
      0 ? (
        <section className="border-y border-border bg-page-muted/60 py-16 md:py-20">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-secondary-hover">
                  Encuentra tu próxima receta
                </p>

                <h2 className="mt-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
                  Explora por categorías
                </h2>

                <p className="mt-3 leading-7 text-muted-foreground">
                  Navega por estilos, momentos y tipos de cocina para encontrar justo lo que te apetece.
                </p>
              </div>


              <Link
                href="/categories"
                className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-secondary-hover transition hover:bg-secondary/10"
              >
                Todas las categorías

                <ArrowRight
                  className="size-4"
                  aria-hidden="true"
                />
              </Link>
            </div>


            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCategories.map(
                (
                  category,
                ) => (
                  <CategoryCard
                    key={
                      category.id
                    }
                    category={
                      category
                    }
                    illustratedIcon
                  />
                ),
              )}
            </div>
          </Container>
        </section>
      ) : null}


      {/* ===================================================
          LATEST RECIPES
      =================================================== */}

      {latestRecipes.length >
      0 ? (
        <section className="cocihub-home-editorial bg-page py-16 md:py-20" aria-labelledby="home-latest-heading">
          <Container className="cocihub-home-editorial-container">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-brand">
                  <Clock3
                    className="size-5"
                    aria-hidden="true"
                  />

                  <p className="text-sm font-semibold uppercase tracking-[0.16em]">
                    Recién publicadas
                  </p>
                </div>

                <h2 id="home-latest-heading" className="mt-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
                  Últimas recetas
                </h2>

                <p className="mt-3 leading-7 text-muted-foreground">
                  Las incorporaciones más recientes a la cocina de CociHub.
                </p>
              </div>


              <Link
                href="/recipes?order=newest"
                className="cocihub-button cocihub-button--outline cocihub-button--md"
              >
                Ver más recientes

                <ArrowRight
                  className="size-4"
                  aria-hidden="true"
                />
              </Link>
            </div>


            <div className="cocihub-home-editorial-grid mt-8" data-count={latestRecipes.length}>
              {latestRecipes.map(
                (
                  recipe,
                ) => (
                  <RecipeCard
                    key={
                      recipe.id
                    }
                    recipe={
                      recipe
                    }
                  />
                ),
              )}
            </div>
          </Container>
        </section>
      ) : null}


      {/* ===================================================
          EMPTY STATE
      =================================================== */}

      {!hasRecipes ? (
        <section className="py-16 md:py-20">
          <Container>
            <div className="rounded-3xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center shadow-sm">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                <ChefHat
                  className="size-7"
                  aria-hidden="true"
                />
              </span>

              <h2 className="mt-5 font-serif text-3xl font-bold text-foreground">
                La cocina está a punto de empezar
              </h2>


              <p className="mx-auto mt-4 max-w-xl leading-7 text-muted-foreground">
                Todavía no hay recetas publicadas. Cuando llegue la primera, aparecerá aquí.
              </p>
            </div>
          </Container>
        </section>
      ) : null}


      {/* ===================================================
          COMMUNITY CTA
      =================================================== */}

      {hasRecipes ? (
        <section className="py-16 md:py-20">
          <Container>
            <div className="cocihub-community-cta rounded-3xl px-6 py-12 text-center shadow-lg md:px-12 md:py-14">


              <div>
                <p className="cocihub-cta-tag text-sm font-semibold uppercase tracking-[0.16em]">
                  De cocina en cocina
                </p>


                <h2 className="mx-auto mt-3 max-w-3xl font-serif text-3xl font-bold md:text-4xl">
                  ¿Tienes una receta que merece seguir pasando de una mesa a otra?
                </h2>


                <p className="cocihub-cta-description mx-auto mt-4 max-w-2xl leading-7">
                  Comparte tus recetas, descubre las de otras personas y ayuda a que las buenas ideas sigan creciendo dentro de CociHub.
                </p>


                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/mi-cocihub/recetas/nueva"
                    className="cocihub-cta-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold shadow-sm transition duration-200 hover:shadow-md"
                  >
                    Compartir una receta

                    <ArrowRight
                      className="size-4"
                      aria-hidden="true"
                    />
                  </Link>


                  <Link
                    href="/recipes"
                    className="cocihub-cta-secondary inline-flex min-h-12 items-center justify-center rounded-xl px-6 py-3 font-semibold transition"
                  >
                    Explorar la comunidad
                  </Link>
                </div>
              </div>
            </div>
          </Container>
        </section>
      ) : null}

    </main>
  );
}
