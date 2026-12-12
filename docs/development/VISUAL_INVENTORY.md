# CociHub — Inventario visual y entrega preliminar a diseño

Fecha: 2026-12-12. Baseline: `85743d4c359f437ef3de945e75eddee3da5f070c`.
Fuente: inventario estático SHA-256 `061ef1f44c78951d4deff2dba084bff38b94757374323af74d2a6a5f6f819ed9`.

## Alcance y clasificación propuesta

Preservar: identidad aprobada, originales PNG, WebP de entrega, máscaras SVG, comportamiento accesible 15.12, flujos y permisos, contratos de imágenes y optimizaciones 15.09–15.11.

Revisar: contraste funcional, colores literales, consistencia de tokens, primitivas UI, iconos equivalentes, jerarquía, formularios extensos y adaptación en estados no cubiertos. No extraer componentes solo por repetición de clases.

Rediseñar posteriormente: Home, presentación de categorías, tarjetas, navegación y jerarquía editorial según diseño aprobado. No se autoriza rediseño ahora.

## Inventario cuantitativo

109 TSX (49 bajo src/components), 27 archivos de página, 9 recursos public, 1 CSS, 4209 grupos estáticos y 137 dinámicos no expandidos.

## Rutas de archivo

| Ruta | Archivo |
|---|---|
| `/about` | `src/app/(public)/about/page.tsx` |
| `/categories/[slug]` | `src/app/(public)/categories/[slug]/page.tsx` |
| `/categories` | `src/app/(public)/categories/page.tsx` |
| `/cookies` | `src/app/(public)/cookies/page.tsx` |
| `/legal-notice` | `src/app/(public)/legal-notice/page.tsx` |
| `/` | `src/app/(public)/page.tsx` |
| `/privacy` | `src/app/(public)/privacy/page.tsx` |
| `/recipes/[slug]` | `src/app/(public)/recipes/[slug]/page.tsx` |
| `/recipes` | `src/app/(public)/recipes/page.tsx` |
| `/admin/categories` | `src/app/admin/categories/page.tsx` |
| `/admin/comments` | `src/app/admin/comments/page.tsx` |
| `/admin/ingredients` | `src/app/admin/ingredients/page.tsx` |
| `/admin` | `src/app/admin/page.tsx` |
| `/admin/recipes/[id]/edit` | `src/app/admin/recipes/[id]/edit/page.tsx` |
| `/admin/recipes/[id]/preview` | `src/app/admin/recipes/[id]/preview/page.tsx` |
| `/admin/recipes/import` | `src/app/admin/recipes/import/page.tsx` |
| `/admin/recipes/new` | `src/app/admin/recipes/new/page.tsx` |
| `/admin/recipes` | `src/app/admin/recipes/page.tsx` |
| `/complete-profile` | `src/app/complete-profile/page.tsx` |
| `/login` | `src/app/login/page.tsx` |
| `/mi-cocihub` | `src/app/mi-cocihub/page.tsx` |
| `/mi-cocihub/perfil` | `src/app/mi-cocihub/perfil/page.tsx` |
| `/mi-cocihub/recetas/[id]/editar` | `src/app/mi-cocihub/recetas/[id]/editar/page.tsx` |
| `/mi-cocihub/recetas/nueva` | `src/app/mi-cocihub/recetas/nueva/page.tsx` |
| `/mi-cocihub/recetas` | `src/app/mi-cocihub/recetas/page.tsx` |
| `/register/check-email` | `src/app/register/check-email/page.tsx` |
| `/register` | `src/app/register/page.tsx` |

## Componentes y dependencias locales

| Archivo | Líneas | JSX | Estáticas | Dinámicas | Importaciones locales |
|---|---:|---:|---:|---:|---|
| `src/app/(public)/about/page.tsx` | 507 | 94 | 81 | 0 | `@/components/layout/container` |
| `src/app/(public)/categories/[slug]/layout.tsx` | 115 | 0 | 0 | 0 | `@/config/site`, `@/services/categories/public-category-service` |
| `src/app/(public)/categories/[slug]/page.tsx` | 1162 | 101 | 93 | 0 | `@/components/layout/container`, `@/components/recipes/recipe-card`, `@/config/recipe-category-hero-images`, `@/config/recipe-category-icons`, `@/config/recipe-category-sections`, `@/services/categories/public-category-service`, `@/types/public-category`, `@/types/public-recipe` |
| `src/app/(public)/categories/layout.tsx` | 67 | 0 | 0 | 0 | `@/config/site` |
| `src/app/(public)/categories/page.tsx` | 860 | 97 | 73 | 6 | `@/components/layout/container`, `@/config/recipe-category-icons`, `@/config/recipe-category-sections`, `@/services/categories/public-category-service`, `@/types/public-category` |
| `src/app/(public)/cookies/layout.tsx` | 33 | 0 | 0 | 0 | `@/lib/seo/create-static-page-metadata` |
| `src/app/(public)/cookies/page.tsx` | 126 | 19 | 12 | 0 | `@/components/legal/legal-page-layout` |
| `src/app/(public)/error.tsx` | 50 | 1 | 0 | 0 | `@/components/errors/error-state` |
| `src/app/(public)/layout.tsx` | 48 | 4 | 2 | 0 | `@/components/layout/public-footer`, `@/components/layout/public-header` |
| `src/app/(public)/legal-notice/layout.tsx` | 33 | 0 | 0 | 0 | `@/lib/seo/create-static-page-metadata` |
| `src/app/(public)/legal-notice/page.tsx` | 207 | 40 | 27 | 0 | `@/components/legal/legal-page-layout` |
| `src/app/(public)/not-found.tsx` | 10 | 1 | 0 | 0 | `@/components/errors/not-found-content` |
| `src/app/(public)/page.tsx` | 610 | 110 | 98 | 0 | `@/components/categories/category-card`, `@/components/layout/container`, `@/components/recipes/recipe-card`, `@/components/recipes/recipe-search-autocomplete`, `@/services/categories/public-category-service`, `@/services/recipes/public-home-recipe-service` |
| `src/app/(public)/privacy/layout.tsx` | 33 | 0 | 0 | 0 | `@/lib/seo/create-static-page-metadata` |
| `src/app/(public)/privacy/page.tsx` | 189 | 31 | 21 | 0 | `@/components/legal/legal-page-layout` |
| `src/app/(public)/recipes/[slug]/layout.tsx` | 455 | 1 | 0 | 0 | `@/config/site`, `@/services/recipes/public-recipe-service`, `@/types/public-recipe` |
| `src/app/(public)/recipes/[slug]/page.tsx` | 1369 | 206 | 177 | 0 | `@/components/recipes/recipe-comments-section`, `@/components/recipes/recipe-ingredients`, `@/components/recipes/recipe-rating-summary`, `@/components/recipes/recipe-share-actions`, `@/services/recipes/public-related-recipe-service`, `@/services/recipes/public-recipe-service`, `@/services/recipes/public-allergen-coverage-service`, `@/lib/recipes/allergen-coverage`, `@/types/public-recipe` |
| `src/app/(public)/recipes/layout.tsx` | 33 | 0 | 0 | 0 | `@/lib/seo/create-static-page-metadata` |
| `src/app/(public)/recipes/page.tsx` | 520 | 32 | 25 | 2 | `@/components/layout/container`, `@/components/recipes/recipe-card`, `@/components/recipes/recipe-filters`, `@/services/recipes/public-recipe-list-service`, `@/services/recipes/recipe-rating-service`, `@/types/public-recipe`, `@/types/public-recipe-filters` |
| `src/app/admin/categories/page.tsx` | 167 | 29 | 25 | 0 | `@/components/admin/categories/category-create-form`, `@/app/admin/categories/actions`, `@/services/categories/category-service` |
| `src/app/admin/comments/page.tsx` | 68 | 12 | 10 | 0 | `@/components/admin/comments/admin-recipe-comments-panel`, `@/services/recipes/admin-recipe-comment-service` |
| `src/app/admin/error.tsx` | 121 | 14 | 14 | 0 |  |
| `src/app/admin/ingredients/page.tsx` | 501 | 72 | 63 | 2 | `@/components/admin/ingredients/food-catalog-editor`, `@/services/ingredients/admin-food-catalog-service`, `@/schemas/admin-food-catalog-query-schema` |
| `src/app/admin/layout.tsx` | 109 | 0 | 0 | 0 | `@/lib/supabase/server` |
| `src/app/admin/page.tsx` | 134 | 28 | 27 | 0 | `./actions` |
| `src/app/admin/recipes/[id]/edit/page.tsx` | 1065 | 48 | 35 | 0 | `@/components/admin/recipes/admin-recipe-editor-stepper`, `@/components/admin/recipes/recipe-additional-info-form`, `@/components/admin/recipes/recipe-allergens-form`, `@/components/admin/recipes/recipe-basic-info-form`, `@/components/admin/recipes/recipe-classification-form`, `@/components/admin/recipes/recipe-delete-form`, `@/components/admin/recipes/recipe-image-uploader`, `@/components/admin/recipes/recipe-ingredients-form`, `@/components/admin/recipes/recipe-publication-form`, `@/components/admin/recipes/recipe-review-form`, `@/components/admin/recipes/recipe-servings-form`, `@/components/admin/recipes/recipe-steps-form`, `@/components/admin/recipes/recipe-times-form`, `@/lib/recipes/get-publication-readiness`, `@/services/recipes/recipe-review-service`, `@/services/recipes/recipe-service` |
| `src/app/admin/recipes/[id]/preview/page.tsx` | 934 | 105 | 97 | 0 | `@/services/recipes/recipe-preview-service` |
| `src/app/admin/recipes/import/page.tsx` | 81 | 13 | 11 | 0 | `@/components/admin/recipes/ai-recipe-import-uploader`, `@/components/layout/container` |
| `src/app/admin/recipes/new/page.tsx` | 303 | 42 | 37 | 0 | `./actions` |
| `src/app/admin/recipes/page.tsx` | 346 | 32 | 29 | 2 | `@/services/recipes/recipe-service` |
| `src/app/complete-profile/complete-profile-form.tsx` | 145 | 13 | 11 | 0 | `./actions` |
| `src/app/complete-profile/page.tsx` | 185 | 17 | 16 | 0 | `@/lib/supabase/server`, `./complete-profile-form` |
| `src/app/layout.tsx` | 142 | 2 | 0 | 1 | `@/config/site`, `./globals.css` |
| `src/app/login/layout.tsx` | 41 | 0 | 0 | 0 |  |
| `src/app/login/login-form.tsx` | 288 | 26 | 22 | 0 | `@/components/auth/google-auth-button`, `./actions` |
| `src/app/login/page.tsx` | 77 | 13 | 12 | 0 | `./login-form` |
| `src/app/mi-cocihub/page.tsx` | 1598 | 135 | 129 | 2 | `@/components/layout/public-header`, `@/config/profile-hero-presets`, `@/lib/supabase/server`, `@/lib/recipes/recipe-image-delivery`, `./actions` |
| `src/app/mi-cocihub/perfil/avatar-form.tsx` | 1148 | 38 | 35 | 2 | `./profile-actions` |
| `src/app/mi-cocihub/perfil/dashboard-hero-form.tsx` | 1937 | 113 | 96 | 7 | `@/config/profile-hero-presets`, `./dashboard-hero-actions` |
| `src/app/mi-cocihub/perfil/page.tsx` | 754 | 41 | 37 | 0 | `@/components/layout/public-header`, `@/lib/supabase/server`, `@/lib/recipes/recipe-image-delivery`, `./avatar-form`, `./dashboard-hero-form`, `./profile-form` |
| `src/app/mi-cocihub/perfil/profile-form.tsx` | 413 | 38 | 34 | 0 | `./profile-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/additional-info-form.tsx` | 1005 | 87 | 71 | 1 | `@/schemas/recipe-additional-info-schema`, `./additional-info-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/basic-info-form.tsx` | 962 | 106 | 96 | 1 | `@/lib/recipes/slugify`, `@/schemas/recipe-basic-info-schema`, `./actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/classification-form.tsx` | 2143 | 153 | 131 | 13 | `@/config/recipe-category-sections`, `@/schemas/community-recipe-classification-schema`, `@/services/recipes/recipe-service`, `./classification-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/image-form.tsx` | 2290 | 178 | 163 | 10 | `@/lib/images/user-photo-preparation`, `@/schemas/community-recipe-image-schema`, `@/lib/recipes/recipe-image-delivery`, `@/lib/recipes/versioned-image-workflow`, `./versioned-image-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/ingredients-form.tsx` | 2517 | 188 | 144 | 24 | `@/schemas/recipe-ingredients-schema`, `./ingredients-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/page.tsx` | 968 | 37 | 26 | 0 | `@/components/layout/public-header`, `@/components/recipes/recipe-editor-stepper`, `@/lib/supabase/server`, `@/lib/recipes/recipe-image-delivery`, `@/lib/recipes/versioned-image-workflow`, `@/services/recipes/community-recipe-service`, `@/services/recipes/recipe-service`, `./additional-info-form`, `./basic-info-form`, `./classification-form`, `./image-form`, `./ingredients-form`, `./review-form`, `./servings-form`, `./steps-form`, `./times-form` |
| `src/app/mi-cocihub/recetas/[id]/editar/review-form.tsx` | 2105 | 250 | 221 | 12 | `./review-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/servings-form.tsx` | 943 | 91 | 79 | 2 | `@/schemas/recipe-servings-schema`, `./servings-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/steps-form.tsx` | 1541 | 169 | 154 | 2 | `@/schemas/recipe-steps-schema`, `./steps-actions` |
| `src/app/mi-cocihub/recetas/[id]/editar/times-form.tsx` | 1273 | 119 | 109 | 4 | `@/schemas/community-recipe-times-schema`, `@/schemas/recipe-steps-schema`, `./times-actions` |
| `src/app/mi-cocihub/recetas/nueva/new-recipe-form.tsx` | 337 | 27 | 24 | 0 | `./actions` |
| `src/app/mi-cocihub/recetas/nueva/page.tsx` | 412 | 60 | 53 | 0 | `@/components/layout/public-header`, `@/lib/supabase/server`, `./new-recipe-form` |
| `src/app/mi-cocihub/recetas/page.tsx` | 1119 | 90 | 76 | 6 | `@/components/layout/public-header`, `@/lib/supabase/server`, `@/lib/recipes/recipe-image-delivery`, `./reopen-recipe-actions` |
| `src/app/not-found.tsx` | 26 | 5 | 2 | 0 | `@/components/errors/not-found-content`, `@/components/layout/public-footer`, `@/components/layout/public-header` |
| `src/app/opengraph-image.tsx` | 328 | 14 | 0 | 0 | `@/config/site` |
| `src/app/register/check-email/page.tsx` | 401 | 44 | 37 | 0 | `@/lib/auth/email-confirmation`, `./actions` |
| `src/app/register/layout.tsx` | 48 | 0 | 0 | 0 |  |
| `src/app/register/page.tsx` | 70 | 13 | 12 | 0 | `./register-form` |
| `src/app/register/register-form.tsx` | 569 | 53 | 45 | 0 | `@/components/auth/google-auth-button`, `./actions` |
| `src/components/admin/categories/category-create-form.tsx` | 187 | 15 | 12 | 0 | `@/app/admin/categories/actions` |
| `src/components/admin/comments/admin-recipe-comments-panel.tsx` | 588 | 54 | 49 | 3 | `@/app/admin/comments/actions`, `@/services/recipes/admin-recipe-comment-service` |
| `src/components/admin/ingredients/food-catalog-editor.tsx` | 811 | 52 | 47 | 1 | `@/app/admin/ingredients/actions`, `@/services/ingredients/admin-food-catalog-service` |
| `src/components/admin/recipes/admin-recipe-editor-stepper.tsx` | 145 | 12 | 10 | 2 |  |
| `src/components/admin/recipes/ai-recipe-import-draft-actions.tsx` | 228 | 11 | 10 | 0 | `@/schemas/ai-recipe-import-schema`, `@/types/ai-recipe-draft-api` |
| `src/components/admin/recipes/ai-recipe-import-review.tsx` | 2036 | 161 | 126 | 0 | `@/schemas/ai-recipe-import-schema` |
| `src/components/admin/recipes/ai-recipe-import-uploader.tsx` | 809 | 50 | 44 | 1 | `@/components/admin/recipes/ai-recipe-import-draft-actions`, `@/components/admin/recipes/ai-recipe-import-review`, `@/schemas/ai-recipe-import-schema`, `@/types/ai-recipe-import-api` |
| `src/components/admin/recipes/recipe-additional-info-form.tsx` | 1082 | 90 | 75 | 0 | `@/app/admin/recipes/[id]/edit/actions`, `@/schemas/recipe-additional-info-schema` |
| `src/components/admin/recipes/recipe-allergens-form.tsx` | 1022 | 63 | 55 | 1 | `@/app/admin/recipes/[id]/edit/actions`, `@/app/admin/recipes/[id]/edit/allergen-review-actions`, `@/schemas/recipe-allergens-schema` |
| `src/components/admin/recipes/recipe-basic-info-form.tsx` | 601 | 34 | 29 | 0 | `@/app/admin/recipes/[id]/edit/actions`, `@/lib/recipes/slugify`, `@/schemas/recipe-basic-info-schema` |
| `src/components/admin/recipes/recipe-classification-form.tsx` | 838 | 69 | 54 | 0 | `@/config/recipe-category-sections`, `@/app/admin/recipes/[id]/edit/actions`, `@/schemas/recipe-classification-schema`, `@/services/recipes/recipe-service` |
| `src/components/admin/recipes/recipe-delete-form.tsx` | 261 | 16 | 15 | 0 | `@/app/admin/recipes/[id]/edit/actions`, `@/schemas/recipe-publication-schema` |
| `src/components/admin/recipes/recipe-image-uploader.tsx` | 102 | 10 | 9 | 0 | `@/app/admin/recipes/[id]/edit/versioned-image-actions`, `@/components/admin/recipes/versioned-recipe-image-editor` |
| `src/components/admin/recipes/recipe-ingredients-form.tsx` | 1941 | 97 | 90 | 0 | `@/app/admin/recipes/[id]/edit/actions`, `@/schemas/recipe-ingredients-schema` |
| `src/components/admin/recipes/recipe-publication-form.tsx` | 792 | 71 | 64 | 2 | `@/app/admin/recipes/[id]/edit/actions`, `@/lib/recipes/get-publication-readiness`, `@/schemas/recipe-publication-schema` |
| `src/components/admin/recipes/recipe-review-form.tsx` | 703 | 61 | 59 | 0 | `@/app/admin/recipes/[id]/edit/review-actions` |
| `src/components/admin/recipes/recipe-servings-form.tsx` | 376 | 22 | 21 | 0 | `@/app/admin/recipes/[id]/edit/actions`, `@/schemas/recipe-servings-schema` |
| `src/components/admin/recipes/recipe-steps-form.tsx` | 1440 | 87 | 79 | 0 | `@/app/admin/recipes/[id]/edit/actions`, `@/schemas/recipe-steps-schema` |
| `src/components/admin/recipes/recipe-times-form.tsx` | 595 | 47 | 45 | 0 | `@/app/admin/recipes/[id]/edit/actions`, `@/schemas/recipe-times-schema` |
| `src/components/admin/recipes/versioned-recipe-image-editor.tsx` | 1122 | 67 | 63 | 3 | `@/lib/images/user-photo-preparation`, `@/schemas/community-recipe-image-schema`, `@/lib/recipes/recipe-image-delivery`, `@/lib/recipes/versioned-image-workflow`, `@/app/admin/recipes/[id]/edit/versioned-image-actions` |
| `src/components/auth/google-auth-button.tsx` | 171 | 12 | 5 | 0 | `@/lib/supabase/client` |
| `src/components/categories/category-card.tsx` | 76 | 13 | 13 | 0 | `@/types/public-category` |
| `src/components/errors/error-state.tsx` | 101 | 13 | 13 | 0 |  |
| `src/components/errors/not-found-content.tsx` | 127 | 21 | 21 | 0 | `@/components/layout/container` |
| `src/components/layout/auto-closing-details.tsx` | 131 | 1 | 0 | 1 |  |
| `src/components/layout/container.tsx` | 32 | 1 | 0 | 1 |  |
| `src/components/layout/public-footer.tsx` | 153 | 27 | 25 | 0 | `@/components/layout/container` |
| `src/components/layout/public-header.tsx` | 942 | 86 | 79 | 2 | `@/components/layout/auto-closing-details`, `@/components/auth/public-auth-actions`, `@/components/layout/container`, `@/lib/supabase/server` |
| `src/components/legal/legal-page-layout.tsx` | 101 | 16 | 14 | 0 | `@/components/layout/container` |
| `src/components/recipes/recipe-author-attribution.tsx` | 154 | 7 | 7 | 0 |  |
| `src/components/recipes/recipe-card.tsx` | 269 | 26 | 26 | 0 | `@/types/public-recipe` |
| `src/components/recipes/recipe-comments-panel.tsx` | 1742 | 96 | 88 | 6 | `@/lib/images/user-photo-preparation`, `@/app/(public)/recipes/comment-actions`, `@/lib/supabase/client`, `@/app/(public)/recipes/comment-pagination-actions`, `@/services/recipes/recipe-comment-service` |
| `src/components/recipes/recipe-comments-section.tsx` | 27 | 1 | 0 | 0 | `@/components/recipes/recipe-comments-panel`, `@/services/recipes/recipe-comment-service` |
| `src/components/recipes/recipe-editor-stepper.tsx` | 170 | 16 | 12 | 4 |  |
| `src/components/recipes/recipe-filters.tsx` | 450 | 59 | 36 | 0 | `@/types/public-recipe-filters` |
| `src/components/recipes/recipe-ingredients.tsx` | 407 | 37 | 34 | 0 | `@/types/public-recipe` |
| `src/components/recipes/recipe-rating-control.tsx` | 463 | 18 | 15 | 3 | `@/app/(public)/recipes/rating-actions` |
| `src/components/recipes/recipe-rating-summary.tsx` | 83 | 3 | 1 | 0 | `@/components/recipes/recipe-rating-control`, `@/components/recipes/recipe-author-attribution`, `@/services/recipes/recipe-rating-service`, `@/services/recipes/public-recipe-author-service` |
| `src/components/recipes/recipe-search-autocomplete.tsx` | 752 | 30 | 26 | 1 |  |
| `src/components/recipes/recipe-share-actions.tsx` | 339 | 18 | 18 | 0 |  |
| `src/components/ui/button.tsx` | 80 | 3 | 1 | 1 |  |
| `src/components/ui/checkbox.tsx` | 70 | 7 | 5 | 1 |  |
| `src/components/ui/form-error.tsx` | 32 | 3 | 2 | 0 |  |
| `src/components/ui/form-field.tsx` | 65 | 6 | 4 | 1 | `@/components/ui/form-error` |
| `src/components/ui/input.tsx` | 32 | 1 | 0 | 1 |  |
| `src/components/ui/radio-group.tsx` | 85 | 10 | 8 | 0 |  |
| `src/components/ui/select.tsx` | 47 | 3 | 2 | 1 |  |
| `src/components/ui/switch.tsx` | 72 | 8 | 6 | 1 |  |
| `src/components/ui/textarea.tsx` | 34 | 1 | 0 | 1 |  |

## Primitivas UI: importadores TSX directos

- `src/components/ui/button.tsx`: 0 — sin importación directa detectada
- `src/components/ui/checkbox.tsx`: 0 — sin importación directa detectada
- `src/components/ui/form-error.tsx`: 1 — `src/components/ui/form-field.tsx`
- `src/components/ui/form-field.tsx`: 0 — sin importación directa detectada
- `src/components/ui/input.tsx`: 0 — sin importación directa detectada
- `src/components/ui/radio-group.tsx`: 0 — sin importación directa detectada
- `src/components/ui/select.tsx`: 0 — sin importación directa detectada
- `src/components/ui/switch.tsx`: 0 — sin importación directa detectada
- `src/components/ui/textarea.tsx`: 0 — sin importación directa detectada

## Variables CSS (declaraciones, no valores computados)

- `--color-brand-primary: #d95d39`
- `--color-brand-primary-hover: #a63f25`
- `--color-brand-secondary: #718c66`
- `--color-brand-secondary-hover: #4e6847`
- `--color-brand-accent: #e5a93d`
- `--color-background: #fff9f2`
- `--color-background-muted: #f4e9dc`
- `--color-surface: #ffffff`
- `--color-surface-hover: #fff4e8`
- `--color-text-primary: #292522`
- `--color-text-secondary: #6f675f`
- `--color-text-inverse: #ffffff`
- `--color-text-disabled: #a39a92`
- `--color-border-default: #ded3c8`
- `--color-border-strong: #c8b9aa`
- `--color-border-focus: #d95d39`
- `--color-success: #3f7d57`
- `--color-warning: #d48b24`
- `--color-error: #c84545`
- `--color-info: #3978a8`
- `--shadow-xs: 0 1px 2px rgb(41 37 34 / 6%)`
- `--shadow-sm: 0 2px 6px rgb(41 37 34 / 8%)`
- `--shadow-md: 0 8px 24px rgb(41 37 34 / 10%)`
- `--shadow-lg: 0 16px 40px rgb(41 37 34 / 14%)`
- `--duration-fast: 150ms`
- `--duration-normal: 200ms`
- `--duration-slow: 300ms`
- `--ease-default: cubic-bezier(0.2, 0, 0, 1)`
- `--font-sans: var(--font-inter)`
- `--font-serif: var(--font-lora)`
- `--color-brand: var(--color-brand-primary)`
- `--color-brand-hover: var(--color-brand-primary-hover)`
- `--color-secondary: var(--color-brand-secondary)`
- `--color-secondary-hover: var(--color-brand-secondary-hover)`
- `--color-accent: var(--color-brand-accent)`
- `--color-page: var(--color-background)`
- `--color-page-muted: var(--color-background-muted)`
- `--color-surface: var(--color-surface)`
- `--color-surface-hover: var(--color-surface-hover)`
- `--color-foreground: var(--color-text-primary)`
- `--color-muted-foreground: var(--color-text-secondary)`
- `--color-inverse: var(--color-text-inverse)`
- `--color-disabled: var(--color-text-disabled)`
- `--color-border: var(--color-border-default)`
- `--color-border-strong: var(--color-border-strong)`
- `--color-success: var(--color-success)`
- `--color-warning: var(--color-warning)`
- `--color-error: var(--color-error)`
- `--color-info: var(--color-info)`
- `--radius-sm: 0.5rem`
- `--radius-md: 0.75rem`
- `--radius-lg: 1rem`
- `--radius-xl: 1.25rem`
- `@media (prefers-reduced-motion: reduce)`

## Contraste teórico de colores sólidos

| Primer color | Segundo color | Relación |
|---|---|---:|
| text-inverse | brand-primary | 3.77:1 |
| brand-primary | background | 3.60:1 |
| text-inverse | brand-secondary | 3.72:1 |
| text-inverse | brand-accent | 2.08:1 |
| text-primary | background | 14.53:1 |
| text-secondary | background | 5.31:1 |
| text-inverse | brand-primary-hover | 6.25:1 |
| text-inverse | error | 4.78:1 |

No representa el contraste efectivo de toda la interfaz, transparencias, estados o fondos de imágenes. Revisar durante diseño y validación final.

## Recursos gráficos

| Archivo | Bytes | Formato | Dimensiones | SHA-256 |
|---|---:|---|---|---|
| `public/brand/cocihub-logo.png` | 613141 | png | 1254 × 1254 | `b6d0f42f977382b4f20b4af0994e63d8f5be46824493d9b199c6c0484068e7d8` |
| `public/brand/cocihub-mark-outline.png` | 561601 | png | 1254 × 1254 | `06dcdab2e1a5f5c8534709ee1e1c4ef7050b9d7e9aa592920ebf64327c36f9ce` |
| `public/brand/cocihub-mark-outline.webp` | 356034 | webp | 1254 × 1254 | `e3ea396243d6297000d6049a8e5530bf463b6b0b59d7d60c9ec194efcb7bd477` |
| `public/brand/cocihub-mark.png` | 659597 | png | 1254 × 1254 | `51d560b9051f4fcf723a02027cd77ba2656131a8566cd2ee999253b9113fd64a` |
| `public/brand/cocihub-mark.webp` | 420284 | webp | 1254 × 1254 | `24b07a7a4c8fb56ff66e6981296af58e931e1d6742d70cfb26a97890006aef13` |
| `public/category-heroes/cocina-mexicana.png` | 3037123 | png | 1672 × 941 | `b09057693a151118fae364469b97630d1f6349866f012e541ab5e7800d653bd9` |
| `public/category-heroes/cocina-mexicana.webp` | 380382 | webp | 1672 × 941 | `35f6daeda8aa0f498c3fd6e030a99370e06f865192d73eedbe1231d273e543f5` |
| `public/masks/category-hero-curve.svg` | 276 | svg | 100 × 100 | `51e198a71b86d2e9ffbf90d087bd2f13d1cec76d2510afeb5f4053555adbbff7` |
| `public/masks/recipe-hero-curve.svg` | 250 | svg | 100 × 100 | `6e374c9cb9e9fa7a7e48f854cc481f4a4b20597cc29d7852897f15cd4a5ba37a` |

### Referencias literales (no prueba de uso real)

- `public/brand/cocihub-logo.png`: sin referencia literal detectada
- `public/brand/cocihub-mark-outline.png`: sin referencia literal detectada
- `public/brand/cocihub-mark-outline.webp`: `src/app/mi-cocihub/recetas/[id]/editar/basic-info-form.tsx`, `src/app/mi-cocihub/recetas/[id]/editar/classification-form.tsx`, `src/app/mi-cocihub/recetas/[id]/editar/ingredients-form.tsx`, `src/app/mi-cocihub/recetas/[id]/editar/page.tsx`, `src/app/mi-cocihub/recetas/[id]/editar/servings-form.tsx`, `src/app/mi-cocihub/recetas/nueva/page.tsx`
- `public/brand/cocihub-mark.png`: sin referencia literal detectada
- `public/brand/cocihub-mark.webp`: `src/components/layout/public-header.tsx`
- `public/category-heroes/cocina-mexicana.png`: sin referencia literal detectada
- `public/category-heroes/cocina-mexicana.webp`: `src/config/recipe-category-hero-images.ts`
- `public/masks/category-hero-curve.svg`: `src/app/(public)/categories/[slug]/page.tsx`
- `public/masks/recipe-hero-curve.svg`: `src/app/(public)/recipes/[slug]/page.tsx`

### Candidatos de favicon y metadatos

- `src/app/favicon.ico`

## Importaciones de iconos (no usos renderizados)

| Elemento | Frecuencia |
|---|---:|
| `ArrowLeft` | 31 |
| `ArrowRight` | 29 |
| `ChefHat` | 21 |
| `Loader2` | 20 |
| `Clock3` | 14 |
| `BookOpen` | 13 |
| `Lightbulb` | 12 |
| `Plus` | 12 |
| `Trash2` | 12 |
| `CheckCircle2` | 10 |
| `Save` | 10 |
| `Eye` | 9 |
| `Pencil` | 9 |
| `AlertTriangle` | 8 |
| `ShieldCheck` | 8 |
| `AlertCircle` | 7 |
| `Check` | 7 |
| `ChevronDown` | 7 |
| `CircleAlert` | 7 |
| `Info` | 7 |
| `Sparkles` | 7 |
| `TriangleAlert` | 7 |
| `X` | 7 |
| `Bot` | 6 |
| `ImagePlus` | 6 |
| `MessageCircle` | 6 |
| `RotateCcw` | 6 |
| `Send` | 6 |
| `Users` | 6 |
| `Copy` | 5 |
| `Search` | 5 |
| `Tags` | 5 |
| `UserRound` | 5 |
| `Archive` | 4 |
| `ArrowDown` | 4 |
| `ArrowUp` | 4 |
| `FilePenLine` | 4 |
| `Home` | 4 |
| `RefreshCw` | 4 |
| `Star` | 4 |
| `Timer` | 4 |
| `Camera` | 3 |
| `EyeOff` | 3 |
| `Flame` | 3 |
| `Snowflake` | 3 |
| `Upload` | 3 |
| `UsersRound` | 3 |
| `Accessibility` | 2 |
| `AtSign` | 2 |
| `CalendarDays` | 2 |
| `CircleCheck` | 2 |
| `FileImage` | 2 |
| `ImageIcon` | 2 |
| `Layers3` | 2 |
| `Link2` | 2 |
| `ListOrdered` | 2 |
| `LockKeyhole` | 2 |
| `LogIn` | 2 |
| `LogOut` | 2 |
| `Mail` | 2 |
| `Minus` | 2 |
| `RefreshCcw` | 2 |
| `Scale` | 2 |
| `Tag` | 2 |
| `UserPlus` | 2 |
| `Utensils` | 2 |
| `UtensilsCrossed` | 2 |
| `Apple` | 1 |
| `Bean` | 1 |
| `Beef` | 1 |
| `ChartBar` | 1 |
| `ChevronUp` | 1 |
| `Circle` | 1 |
| `CircleUserRound` | 1 |
| `ClipboardCheck` | 1 |
| `CloudUpload` | 1 |
| `CookingPot` | 1 |
| `Droplet` | 1 |
| `Drumstick` | 1 |
| `ExternalLink` | 1 |
| `FileCheck2` | 1 |
| `FilePlus2` | 1 |
| `FileText` | 1 |
| `Fish` | 1 |
| `Gauge` | 1 |
| `Grid2X2` | 1 |
| `GripVertical` | 1 |
| `Ham` | 1 |
| `Heart` | 1 |
| `HeartHandshake` | 1 |
| `Hourglass` | 1 |
| `Leaf` | 1 |
| `ListChecks` | 1 |
| `LoaderCircle` | 1 |
| `LucideIcon` | 1 |
| `MailCheck` | 1 |
| `Menu` | 1 |
| `MessageSquareText` | 1 |
| `NotebookTabs` | 1 |
| `Package` | 1 |
| `Palette` | 1 |
| `Sandwich` | 1 |
| `Scan` | 1 |
| `Settings` | 1 |
| `Settings2` | 1 |
| `Share2` | 1 |
| `Shell` | 1 |
| `ShieldQuestion` | 1 |
| `ShoppingBasket` | 1 |
| `SlidersHorizontal` | 1 |
| `SmilePlus` | 1 |
| `Soup` | 1 |
| `XCircle` | 1 |

## Tokens de clase estáticos (top 60)

| Elemento | Frecuencia |
|---|---:|
| `text-sm` | 834 |
| `flex` | 759 |
| `items-center` | 710 |
| `text-muted-foreground` | 678 |
| `font-semibold` | 665 |
| `border` | 657 |
| `border-border` | 581 |
| `rounded-xl` | 495 |
| `text-xs` | 420 |
| `text-foreground` | 390 |
| `transition` | 365 |
| `justify-center` | 352 |
| `size-4` | 352 |
| `gap-2` | 335 |
| `text-brand` | 327 |
| `font-bold` | 322 |
| `mt-2` | 293 |
| `font-serif` | 291 |
| `bg-surface` | 284 |
| `gap-3` | 276 |
| `px-4` | 262 |
| `inline-flex` | 257 |
| `shrink-0` | 248 |
| `rounded-2xl` | 238 |
| `mt-1` | 211 |
| `shadow-sm` | 182 |
| `size-5` | 173 |
| `rounded-full` | 167 |
| `w-full` | 162 |
| `mt-4` | 160 |
| `leading-6` | 158 |
| `py-3` | 152 |
| `leading-5` | 137 |
| `uppercase` | 137 |
| `gap-4` | 136 |
| `mt-3` | 135 |
| `flex-wrap` | 128 |
| `items-start` | 121 |
| `grid` | 113 |
| `text-secondary-hover` | 113 |
| `p-4` | 112 |
| `outline-none` | 111 |
| `mt-5` | 107 |
| `text-2xl` | 106 |
| `px-5` | 103 |
| `focus:border-brand` | 102 |
| `min-w-0` | 102 |
| `hover:bg-page-muted` | 99 |
| `font-medium` | 98 |
| `mx-auto` | 98 |
| `focus:ring-2` | 97 |
| `text-inverse` | 96 |
| `px-3` | 95 |
| `mt-6` | 94 |
| `justify-between` | 93 |
| `bg-brand/10` | 92 |
| `bg-brand` | 90 |
| `p-5` | 90 |
| `overflow-hidden` | 88 |
| `min-h-11` | 87 |

## Grupos repetidos (top 25)

| Elemento | Frecuencia |
|---|---:|
| `size-4` | 208 |
| `size-5` | 93 |
| `font-semibold text-foreground text-sm` | 60 |
| `leading-5 mt-1 text-muted-foreground text-xs` | 46 |
| `size-4 text-brand` | 40 |
| `size-3.5` | 36 |
| `font-semibold text-sm` | 34 |
| `flex gap-3 items-start` | 33 |
| `leading-6 mt-2 text-muted-foreground text-sm` | 33 |
| `font-semibold text-foreground` | 32 |
| `text-muted-foreground text-xs` | 32 |
| `flex-1 min-w-0` | 31 |
| `flex gap-4 items-start` | 30 |
| `font-bold font-serif text-2xl` | 30 |
| `leading-6 mt-1 text-muted-foreground text-sm` | 27 |
| `size-6` | 26 |
| `font-semibold` | 25 |
| `min-w-0` | 23 |
| `mt-1 text-muted-foreground text-xs` | 23 |
| `animate-spin size-4` | 22 |
| `leading-5 mt-2 text-muted-foreground text-xs` | 22 |
| `leading-7 mt-4 text-muted-foreground` | 22 |
| `flex gap-3 items-center` | 21 |
| `text-muted-foreground text-sm` | 19 |
| `flex gap-3` | 18 |

## Colores hexadecimales literales

| Elemento | Frecuencia |
|---|---:|
| `#ded3c8` | 20 |
| `#6f675f` | 15 |
| `#f4e9dc` | 3 |
| `#292522` | 1 |
| `#a63f25` | 1 |
| `#d95d39` | 1 |
| `#e5a93d` | 1 |
| `#fff4e8` | 1 |
| `#fff9f2` | 1 |

## Límites y pendientes

Inventario estático: no prueba de apariencia efectiva, ausencia de código muerto, uso de recursos dinámicos ni cobertura exhaustiva de dispositivos. Validación 15.12 manual 6/6 inicial y 12/12 final; 347/347 JS, no certificación integral. Contraste completo, lectores de pantalla y otras limitaciones 15.11 permanecen pendientes. No acceso a producción ni cambios de código. La decisión final de estilo corresponde a diseño.
