# CociHub — Dossier de entrega a diseño (15.16)

Fecha: 2026-12-13. Baseline documental de entrada: `0750a0ec62a0b172dfd955481cc9ab97a247034c`. El cierre 16/16 depende del checkpoint local y su push verificado. Esta entrega no constituye un lanzamiento ni certificación exhaustiva.

## Base que recibe diseño

- TEST: 141 migraciones instaladas coincidentes, 347/347 JavaScript, TS extendido, lint sin avisos, build PASS (informes del operador). 27/27 SQL, 21/21 rendimiento, 7/7 presupuestos, 21/21 entrega de imágenes (V3 exit 2 por seis limitaciones de evidencia), 8/8 aceptación manual. 911 criterios acumulados (842 + 69); no añadir créditos de regresión.
- 15.13: `VISUAL_INVENTORY.md` es inventario estático, no especificación final. 109 TSX, 27 patrones de páginas, 9 recursos public, favicon, 9 primitivas compartidas; 8 sin uso directo detectado, no eliminación automática. 4209 grupos de clases, 137 dinámicos no expandidos.
- Mantener PNG maestros, WebP optimizados, SVG masks y favicon. No incluir recursos de producción privados en el repositorio.

## Dirección visual propuesta (pendiente de aprobación)

| Área | Propuesta | Criterio de aceptación |
|---|---|---|
| Identidad | Gorro de chef ya elegido; Inter/Lora, terracota #D95D39, salvia #718C66, mostaza #E5A93D, crema #FFF9F2 | Tokens semánticos coherentes, contraste verificado, logo legible |
| Home | Buscador protagonista, más fotografía, categorías visuales, destacadas, comunidad y CTA final | Búsqueda/teclado/estados existentes intactos; sin consultas extra innecesarias |
| Categorías | Personalidad gastronómica; propuesta de óleo para cocina étnica, no IA genérica | Recursos originales/autorizados, texto alternativo, legibilidad |
| Tarjetas y detalle | Probar 16:9, 4:3 y encuadre focal | Sin recortes destructivos, lazy loading en listados y prioridad solo donde corresponda |
| Mi CociHub y administración | Coherencia de formularios, navegación y feedback | Mantener permisos, acciones, reservas, estados, revisión y validaciones |
| Responsive/accesibilidad | Mobile-first, foco opaco, nombres accesibles, contraste y estados de interacción | Probar teclado, zoom, lector de pantalla, varios tamaños y navegadores; no reclamar certificación WCAG sin auditoría |

## Biblioteca fotográfica de referencia (privada)

`~/CociHub-Design/production-reference/`: 10 JPEG, 1.570.293 bytes, seis panorámicas 1600x686. 10 originales verificados; 10 previews y 40 layouts en revisión offline, diez capturas Firefox. No se detectaron EXIF/IPTC/XMP; esto no garantiza ausencia de datos privados. Originales intactos. 16:9 conserva mejor la mayoría; 4:3 útil para sopa azteca; 1:1 detalle/miniatura. Derechos y calidad plena no acreditados. No reutilizar ni importar a TEST sin confirmación de derechos y autorización específica. No nuevas conexiones de producción.

## Contratos no negociables durante integración

- API de imágenes protegidas, autorización antes/después, lector restringido, caché privada/no-store y validación de rutas, formatos y tamaños. No convertir a acceso público ni sustituir por claves privilegiadas. Preservar rutas legacy legibles y nuevas rutas versionadas, reservas, revisión y limpieza diferida.
- Mantener RPC acotadas de búsqueda/Home/categorías/relacionadas, paginación, exclusión de privadas y RLS. No caché compartida de identidad. Referencia HTTP 75 solicitudes en tres rondas, no presupuesto completo del navegador.
- Mantener flujos de editor y administración, moderación, catálogos, alérgenos, comentarios, valoraciones, notificaciones y mensajes seguros. No inferir alérgenos ausentes.
- Trabajar por propuestas aprobadas y cambios pequeños, archivos completos, checkpoint técnico y documental local. GitHub solo lectura por conector. No ramas, merges o despliegue no autorizados.

## Límites que pasan a validación de release

A/B y rendimiento sin originales temporales; transcripciones conservadas. Comparación de hashes históricos de imágenes no reejecutada. Usuario/admin subidas manuales PASS sin atribución SQL/Storage independiente posterior; privada real 404/200/404 validada. Capturas de red filtradas (Home/detalle con caché desactivada, 506/422 ms, JPEG 80,42 kB), no waterfall global. Accesibilidad/contraste/AT/dispositivos no exhaustivos, rendimiento concurrente no certificado. Mantener límites Audit 14 en TEST_REGISTRY y CONTINUITY (cuotas, paginación, perfiles, recuperación, reconciliación >100, gracia natural, programación permanente). Revisar discrepancia bucket público producción vs privado TEST, plan de migración y rollback, credenciales worker antes de activación, aviso pg-delta ICU, logs dinámicos, aserciones env, legal/privacidad, correo/IA y derechos de recursos. La causa del incidente Git sigue sin confirmar. No liberar hasta validación y autorización explícita.

## Secuencia de entrega

1. Diseño propone sistema visual, Home, categorías y tarjetas; Sergio aprueba.
2. Integración incremental en TEST; verificar contratos, regresión y accesibilidad por bloque.
3. Consolidar documentación, revisar puertas de release y planificar despliegue con recuperación.
4. Lanzamiento autorizado. App móvil es evolución posterior, no parte de esta fase.

Referencias: cinco documentos vivos, `VISUAL_INVENTORY.md`, `PROMPT_MAESTRO_CONTINUIDAD.md`. Evidencias privadas bajo `~/.local/state/cocihub/evidence/`, fuera de Git; no exportar credenciales, imágenes ni sesiones. Mantener Terminal 3 detenido hasta verificar worker. La aceptación de esta entrega es documental, no una nueva prueba de la aplicación.

## Phase 16 — Fuselage incremental checkpoint (2026-12-13)

- **CH-ART-001:** approved Mexican guacamole oil painting is master reference. Thick impasto, visible brushwork, rich saturated colors, warm light and depth; consistent artist-like style, culturally appropriate food. Preserve originals; optimized WebP for approved public design assets, not protected user recipe photos. No ornamental UI clutter. Rights and asset authorization required; private production reference library stays outside Git and TEST.
- **CH-UI-001:** light, dark and system appearance; warm semantic tokens, Inter/Lora, original multicolor chef hat `public/brand/cocihub-mark.webp`, local preference and cross-tab synchronization. Preserve focus, keyboard, reduced motion; no image-wide theme filters. Final contrast and flash/CSP verification remain release/implementation gates.
- **CH-UI-002:** demonstrate each specific graphic proposal before code, both themes where applicable; interactive demo when behavior matters. Demo is not acceptance of real application or production authorization.
- **CH-MET-001:** 1 proposal, 2 visual demo, 3 Sergio's personal proposals and demo revisions, 4 explicit approval then local execution, 5 visual check in localhost/TEST, 6 corrections if needed and acceptance; then relevant technical/documentary consolidation. Jarvis design, Chewie engineering, Han/Sergio final approval. No code change before approval; connector read-only. Avoid repeated tests without a reason, count each distinct criterion once.

Implemented and accepted in local TEST: theme foundation with early bootstrap, localStorage and system media preference, cross-tab sync; navigation active underline and responsive header, original logo and role actions retained; V1.2 400 ms sliding indicator superseded by compact V1.4 sol/luna toggle plus independent monitor, 44 px hit targets, reduced motion; community CTA V1.3 separate light/dark palette and original links; footer V1.1 approved #F4E9DC/#342D28 bases, original image and eight links including brand, dynamic year, original slogan. CSS scoped for CTA/footer/selector. No backend changes. Files:
- `src/app/(public)/page.tsx`
- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/components/layout/public-footer.tsx`
- `src/components/layout/public-header.tsx`
- `src/components/layout/public-navigation-link.tsx`
- `src/components/layout/theme-selector.tsx`
- `src/lib/theme/theme-bootstrap.ts`

Approved main Phase 16 scope: 16.01 design system/identity; 16.02 header/navigation/footer; 16.03 Home; 16.04 categories; 16.05 search/catalogue; 16.06 recipe detail; 16.07 Mi CociHub; 16.08 auth; 16.09 admin; 16.10 informational/legal; 16.11 responsive/accessibility; 16.12 regression/consolidation. Fuselage is a partial checkpoint of 16.01 and 16.02; no main action counted as closed here (0/12 retained until scope closure is explicitly reconciled). Shared primitives/components are next; then Home and pictorial carousel. Existing logo, warm colors, dark theme and CTA preserved. Home Fuselage V1.1 is approved visual reference, not implemented except CTA. Carousel: same art both themes, left/bottom CSS fade, responsive, ~8 s rotation, pause/arrow/dot controls, keyboard/swipe, reduced motion, stable dimensions, deferred noninitial images, no periodic DB requests. Mexico guacamole existing; Spain paella provisional in demo; Japan ramen, Italy pasta, France croissant, India curry/naan pending artwork. No new art or imports in checkpoint. Preserve existing search, data, auth, RLS and protected images contracts. Terminal 1 stop for maintenance, 2 local changes, 3 stopped. Resume with shared component proposal and demo only after checkpoint verification.

<!-- PHASE-16-FUSELAGE-CHECKPOINT: 2026-12-13 -->


## Phase 16 — Shared systems incremental checkpoint (2026-12-13)

Entry: `0be2c427b42b1fec284861be556475b2ad4522d2` (Fuselage). This section supersedes earlier next-step instructions for shared systems; historical evidence is retained. Five shared component families integrated and initially accepted in local TEST, not full Phase 16 closure or release certification. Main actions formally closed remain 0/12 pending explicit scope reconciliation; official accumulated criteria **911/911** (842 historical + 69 distinct), zero new credits. Operator-reported observations: Fuselage 47 satisfactory of 48, Systems 36/36, compiled regression 8/8; accumulated 91 satisfactory of 92 observations, not distinct new criteria. No production authorization, deployment, migrations, new dependencies or worker activation. New checkpoint is consolidated only after local commit and remote SHA equality; do not infer its own SHA.

CP-01: 13/13 source hashes before/after build; Next.js 16.5.1, optimized build exit 0, 33/33 generated, compile 9.3 s, TypeScript 13.8 s. ESLint and TypeScript previously PASS in final Feedback recovery. CP-02: operator-reported 8/8 compiled runtime checks; eight GET routes HTTP 200, status only. CP-03: 9/9 original reports indexed, failure and successful HTTP reports separately retained. `P16-RPC-01` remains open: three category summaries and one Home selection RPC messages during build (same pattern as Fuselage); no new RPC errors observed during operator runtime checks. Cause not verified. Non-blocking for this graphical checkpoint, review before release. No claim of full security, performance, accessibility or release certification. Historical release gates and evidence limitations remain.

### Shared systems implemented

- Buttons V1.0: semantic variants, 12 px radius, visible focus, reduced motion; two Home actions integrated. Other variants/loading/disabled not fully live validated because no direct consumers.
- Search & Forms V1.0: 2-character threshold, 280 ms debounce, abort and no-store API preserved; distinguish invalid search/failed suggestion request from empty results. Input, Select, Textarea styled; no direct consumers found at integration, runtime acceptance pending. Preserve native selection and field contracts.
- Cards V1.0 R2: recipe photo 16:10, 20 px radius, 3 px hover lift, 2.5% image scale, difficulty outside photo; original lazy loading, protected URL, conditions and links retained. General category icons with static JSX mapping and generic fallback, existing approved Mexican art only, cultural fallback where art unavailable.
- Tags & Metadata V1.0: difficulty salvia/mostaza/terracota, neutral times/servings/counters, gold rating/featured. Missing data not invented. Dietary tags and allergen detail remain for recipe-detail action; preserve coverage and safety notices.
- Feedback & States V1.0: semantic success/info/warning/error/empty/loading styles; existing public error and form error, catalogue invalid/out-of-range/empty states, empty category state restyled. Existing reset, links, messages, conditions and form alert role preserved. Success/loading without actual consumers, global error recovery and form validation not live exercised here; empty category branch not established by manual tests. Notification logic unchanged.

Preserve original chef logo, header, compact V1.4 theme, CTA, footer, original protected images, API/RPC boundaries, RLS, auth, role checks and existing feature contracts. No new periodic DB queries or backend changes. CH-MET-001, CH-ART-001, CH-UI-001 and CH-UI-002 remain binding.

### Continuity — next work after verified remote checkpoint

Stop Terminal 1 for maintenance, use Terminal 2 for local work, Terminal 3 remains stopped. Verify local and remote SHA, clean working tree and the checkpoint report. Then resume Home Fuselage V1.1 design under CH-MET-001: approved editorial search-first design, remove UI ornaments, preserve original logo/CTA/header/footer, actual data and links. Review any incremental design proposal before integration; no new work until checkpoint verified. Cultural carousel CH-ART-001: Mexican guacamole existing; Spanish paella provisional demo only, Japan ramen, Italy pasta, France croissant, India curry/naan pending artwork. Six cultures planned; 8 s dwell, ~800 ms fade, left/bottom progressive mask, same artwork both themes, arrows/dots/pause, manual interaction pauses, keyboard/swipe, reduced motion no autoplay, stable dimensions, deferred noninitial images, synchronized cultural card. No new DB polling or public bypass of protected recipe photos. Private production-reference assets stay outside Git and TEST; rights/approval required. Maintain separate action scope and future validation of unused primitives and states; no release authorization.

<!-- PHASE-16-SYSTEMS-CHECKPOINT: 2026-12-13 -->


## Phase 16.03 — Home incremental checkpoint (2026-12-14)

Entry checkpoint `a0f08198fefb7ecc31919f38c3da47be086dee5a`. Home blocks A–E accepted in local TEST; F CP-01–03 passed, CP-04 documentation here, CP-05 commit and remote verification pending. This supersedes older Home next-step instructions, preserving historical records. Home action 16.03 can be marked consolidated only after CP-05; do not infer its new SHA or close other main actions automatically. Main-action accounting still requires explicit reconciliation (prior formal baseline 0/12). 911/911 distinct accumulated criteria unchanged; 130 satisfactory manual observations (91 previous + 39 Home), not new criteria. No production authorization or release certification.

CP-01: 24 exact paths/hashes before and after build, Next.js 16.5.1, exit 0, 33/33 static-generation tasks, compile 14.3 s, TypeScript 15.5 s. Public TEST URL and presence of publishable key verified, not all service credentials. CP-02: 7/7 operator-reported compiled runtime checks; 34/34 HTTP 200 with selected HTML/JSON/XML checks and 20/20 served WebP byte hashes. CP-03: nine original report hashes verified, tenth runtime report indexed now. No migrations, new dependencies, new periodic DB requests, production deployment or worker activation. ESLint/TypeScript passed during integration. Preserve protected recipe image/auth/RLS and RPC contracts; new public assets are only approved editorial art.

P16-RPC-01 remains open: three category summaries and one Home selection RPC messages during build; no new RPC errors observed by operator during runtime. Root cause unverified; investigate before release. P16-HOME-ART-01: earlier aesthetic concern addressed by accepted enlarged chamfer, carousel and editorial sections; overall Home acceptance reported. Formal aesthetic closure to be confirmed in checkpoint review, not a functional blocker. No full release, accessibility, load or security regression claimed.

### Home design and implementation

- 16.03.A Hero V1.2: wider layout, prominent CociHub brand, shorter slogan/copy, full-width search and existing actions. Original Mexican guacamole retained in original location.
- 16.03.B: ten countries, twenty PNG masters approved in conversation; twenty optimized WebP deployed locally (about 6.59 MiB combined, 800×600 labels and 1440 px wide panoramas; derived by selection/reframing where needed, no stretching). CH-ART-002: independent label 4:3 and panorama 16:9 or 16:10 per country, PNG masters retained separately, WebP for web, kebab-case `cocina-{slug}-etiqueta.webp` / `-panoramica.webp`. CH-ART-001 oil impasto direction remains binding. Do not assume third-party reference rights or import private production references.
- 16.03.C Carousel V1.4: enlarged art, diagonal chamfer/soft fade, integrated synchronized culture card; 8 s dwell and 800 ms transition, arrows/dots/pause, manual interaction pauses, keyboard/swipe, reduced motion; compact pause/play icon visual 28 px, target 44 px. Existing category response determines eligible slides, no periodic DB requests. `src/config/cuisine-art.ts`, `src/components/layout/home-cuisine-carousel.tsx`, `public/cuisine-art/`.
- 16.03.D Home cultural section: up to six real public categories with 4:3 art, real counters including zero; preserve general categories without duplicating highlighted cultures. Individual category pages not redesigned yet.
- 16.03.E: lead featured recipe editorial composition; remaining featured/latest data and existing routes, missing-image/no-recipes states retained; no changes to selection RPC (max three featured and three latest, no duplicates), photo security, CTA/header/footer. Actual alternative data scenarios not individually established by overall visual acceptance.

Six linked cultures and six carousel indicators observed: Mexico, Spain, Japan, Italy, France, India. Korea, Greece, Morocco, Turkey assets served correctly but slugs not linked in current category index; not proof of DB absence. Investigate actual catalogue/taxonomy in 16.04 without inserting categories artificially. Keep existing original guacamole artwork, shared UI and search unchanged. CH-MET-001, CH-UI-001/002 remain binding.

### Continuity after CP-05

After explicit local commit/push and independent remote SHA equality, verify clean working tree and checkpoint report. Next action 16.04 categories: inspect actual taxonomy and category index before enabling four currently unlinked illustrated slugs; propose/demo and accept index and individual category presentation with label and panorama resources, preserve real counters, routing, filters, related categories, original art and security. No integration before design acceptance. Continue expanding collection independently using CH-ART-001/002. Terminal 1 stopped for maintenance/build, Terminal 2 local execution, Terminal 3 remains stopped. TEST only; production not authorized. Keep all earlier evidence gaps and review P16-RPC-01 before release.

<!-- PHASE-16-HOME-CHECKPOINT: 2026-12-14 -->


## Phase 16.04 — Categories incremental checkpoint (2026-12-15)

Entry checkpoint `aa1ae091c6dace4428d2a964c57f19a9eade72ae`. Diagnosis and A/B/C/E accepted; D custom icons deferred, F CP-01–03 passed, CP-04 documentation here, CP-05 pending. **Partial scope consolidation only**: do not mark 16.04 fully closed while D remains pending. Do not infer the future checkpoint SHA. Prior Home checkpoint and all release gates remain. Main-action accounting still requires explicit reconciliation. 911/911 historical distinct criteria unchanged; 168 satisfactory manual observations (130 prior + 38 categories). TEST only; no production authorization.

CP-01: Next.js 16.5.1, compile 12.6 s, TypeScript 12.9 s, 33/33 static generation tasks, exit 0; seven accepted source hashes preserved. CP-02 operator 8/8, including no new runtime RPC messages observed. CP-03: 45 GET requests, 43 HTTP 200 and two expected 307 redirects; 22/22 public asset bodies match approved SHA-256; XML sitemap 22 unique absolute URLs and sampled populated/empty category policy. Source/evidence manifests unchanged. Local TEST public URL and public-key format checked, running process environment not independently attested. No database mutations, migrations, production deployment, worker activation or full release certification.

Open P16-RPC-01: three category summaries and one Home selection RPC messages during build; root cause unverified, review before release. P16-CAT-ART-01: 31 custom icons pending, preserve current alternatives. Live category with >24 published recipes remains unavailable for multipage integration validation; isolated simulations are not a live dataset. No artificial TEST data inserted.

### Category implementation and decisions

- 16.04.00 diagnosis: 42 public categories (15 ingredients, 15 preparations, 11 cultural, 1 style), 13 populated and 29 empty at diagnostic snapshot; 2 recipes total. Six public cultural slugs have art, five do not; four prepared art slugs not in public taxonomy (not proof of database absence). Direct anonymous RPC probes successful; do not infer build error cause.
- 16.04.A index V1.1: flags for cultural categories, general icons, real counts, four group shortcuts and client filter; responsive and both themes. No new data calls. Preserve Home and accepted flag treatment.
- 16.04.B central `category-presentation.ts` foundation; legacy visual fallback retained, custom artwork catalogue initially empty. Index/detail integration; no new art activated in B.
- 16.04.C: existing Mexican guacamole and curve mask preserved; activate five panoramas (Spain, France, Italy, Japan, India), keep alternate resources for China, Colombia, Venezuela, Ecuador, Peru. Existing hero structure unchanged. Demo V1.1 approved after rejecting card-like hero V1.0; use original Mexican hero as reference.
- 16.04.D: approved direction of 31 unique artisan icons (15+15+1), transparent PNG masters proposed at 512 square, optimized transparent WebP, same asset both themes; work on art separately, no icon assets installed. Do not replace flags. CH-ART-001/002 and CH-MET-001 remain binding.
- 16.04.E: bounded existing `searchPublishedRecipePage`, max 24 per category page, first page only protagonist, remaining grid, URL pagination, invalid parameter recovery, out-of-range state separate from true empty. Metadata identity lookup separated from recipe retrieval. Existing RPC, auth, RLS, image security and ordering contracts preserved; no SQL changes. Category without configured panorama may use a recipe from current page as fallback. No new query loop for full category collection. Estimate 20 search RPCs before vs 1 on initial page for 2,000 recipes; not benchmark. Keep existing service compatibility and query bounds.

### Continuity

Next CP-05: explicitly stage only seven accepted source and eight documented paths, verify exact hashes and local/remote SHA equality, then verify clean tree. No broad staging, reset or production action. After checkpoint, 16.04.D remains open; may advance to 16.05 search/catalogue proposals while art is pending, subject to operator direction and CH-MET-001 proposal/demo/approval workflow. Retain all other historical obligations, P16-RPC-01 and live multipage validation before release. Terminal 1 stop for maintenance, Terminal 2 local scripts, Terminal 3 stopped. Do not claim full phase or release closure.

<!-- PHASE-16-CATEGORIES-PARTIAL-CHECKPOINT: 2026-12-15 -->


## Phase 16.04.D — Custom category iconography V1.0 (2026-12-15)

Entry checkpoint `a0ca49a309de95ca794faf986acbfd6671acd117`. Artistic acceptance by Sergio and Sandra, followed by user-reported localhost ICO-M01–08 PASS (8/8). Installed 31 approved transparent 128×128 WebP illustrations, rendered at 56×56 in the public category index only; 15 ingredient, 15 preparation and 1 style. Original PNG masters preserved outside this implementation. Eleven cultural flags, existing panoramic headers, Home, category detail and data/pagination contracts preserved. No new query, migration, production deployment or worker activation. Normalized configured category names select explicit static artwork; cultural guard and legacy fallback retained. No activation on other surfaces without separate visual acceptance.

Installation report `phase16-category-icons-v10-Zp7bFa/report.txt`, SHA-256 `1a246382a2d1033545bc7be3a256ad6ea8471e9c342b0a75bf15fa7711f0e5e6` (verified against all 33 accepted written-file hashes). Targeted production-mode TEST build completed; HTTP checks 36/36 (31 exact icon bodies and five pages), 31 index image references at 56×56, 11 cultural links. Public RPC diagnostic messages: build 4, targeted runtime 0; counts are log observations, not root-cause analysis. Previous 38 category manual checks + 8 = 46; accumulated 168 + 8 = 176 satisfactory manual observations. 911 historical distinct criteria unchanged. No extra manual or load-test credit from HTTP checks.

P16-CAT-ART-01 resolved for accepted public-index scope, conditional on successful final commit/push verification. 16.04 planned interventions complete after checkpoint, with outstanding P16-RPC-01 and live multipage validation (>24 real published recipes in a category) retained as release obligations. Five cultural paintings still pending where no artwork exists; approved fallback remains. No release authorization or automatic reconciliation of other main-action counts. Next proposed action 16.05.00 search/catalogue diagnosis, then CH-MET-001 proposal/demo/approval workflow. Do not invent a future SHA; verify HEAD and remote. Terminal 3 remains stopped.

Art direction: simple colored emoji-like illustrations with dark rounded outlines; no oil texture for iconography. Oil paintings remain reserved for cultural presentations. PNG masters untouched; WebP derivatives separate.

## Phase 16.05 — Search and catalogue checkpoint (2026-12-16)

Entry checkpoint `819eed8569a75fabd4326f0718003c1f31ce6199` (branch `feat/recipe-interactions`), CociHub-TEST. 16.05.00 diagnostic; 16.05.B catalogue search; additional Home iconography; 16.05.C filters/order; 16.05.D responsive grid; 16.05.E numbered pagination and recovery; 16.05.F CP-01/02 build and HTTP integration. All planned implementation blocks accepted within available TEST scope; final documentation and normal local commit/push verification (CP-03) are required before the new checkpoint is authoritative. Phase 16 and release remain open.

Sergio reported SRC-M01–10 10/10, FLT-M01–12 12/12, GRD-M01–08 8/8 and final graphical acceptance 5/5 PASS; 35 explicitly numbered manual PASS observations, separate from the preceding 176 observations (211 raw reported observations if accumulated, not distinct criteria). Home illustrated cards separately accepted by screenshot; pagination screenshots and continuation approved, but no separately asserted 10/10 pagination checklist. Historical 911 distinct criteria unchanged; no duplicate credits for HTTP or isolated tests. Final graphical acceptance covers desktop without order-selector horizontal overflow, tablet, mobile, clear/dark states and browser console as operator-reported, not direct automation.

CP-01 production-mode TEST build on Next.js 16.5.1/Turbopack: compiled 16.4 s, TypeScript 17.5 s, static generation completed 33/33; ESLint and TypeScript PASS, exact eight pending source paths unchanged. CP-02 compiled local loopback server: 31/31 HTTP requests (30 expected 200, one expected 400; JSON/no-store contract), two published recipes and two cards; five invalid page inputs returned first-page data; filtered and unfiltered recovery targets followed, query preservation checked; seven order options, Home/categories/sample category/recipe and sitemap responsive to HTTP. No production deployment. P16-RPC-01 stays open: four build messages (three category summaries, one Home selection); zero during targeted runtime. Root cause not established; no full security, load or production certification.

Release gates retained: real catalogue with >24 published recipes; genuinely empty unfiltered catalogue; real category with >24 published recipes (separate gate); P16-RPC-01; historical outstanding release/security/accessibility obligations. No synthetic fixtures, DB mutation, migration, production action, dependency or worker activation. Five outstanding cultural paintings retain the approved fallback; 31 existing static WebPs, flags and panoramas preserved. No unrelated main-phase count reconciliation or release authorization.

Catalogue: warm editorial heading ‘¿Qué cocinamos hoy?’, shared autocomplete integrated into the form, four visible filters and separate ordering; scoped responsive 3/2/1 grid (breakpoints 900/640px); existing RecipeCard and identities unchanged. Numbered navigation with visible range, state panels, clear/recovery actions; Home opted into 56px illustrations using the approved transparent WebPs without new art or replacing cultural flags. Retain the accepted visual system and advance recipe detail through proposal/demo/approval.

## Phase 16.06.00.R — Theme bootstrap and dynamic 404 recovery checkpoint (2026-12-16)

Entry checkpoint `0e6786b76f32370e724afe707a179a847f52dd8a` on `feat/recipe-interactions` (local CociHub-TEST). Both 16.06.00 diagnostic versions stopped on the recipe-specific raw HTTP HTML 404 contract, while two published recipe details rendered their core sections. Operator browser screenshots subsequently showed the custom recipe 404 and exposed the React inline-script warning and nonworking theme control. Preserve the two original failed reports; do not retrospectively mark the raw-HTML contract PASS.

16.06.00.R1: only `src/app/layout.tsx`, `src/lib/theme/theme-bootstrap.ts` and new `src/components/layout/theme-bootstrap.tsx` were changed. ESLint, TypeScript, 20 isolated initial theme cases, remount/storage/system handling and SSR markup checks passed. The root supplies trusted, self-contained early script source to the React bridge; the server emits it for early initialization and a fresh client mount restores the theme through the layout effect without rendering a client-inserted script. The runtime refreshes the current root and avoids duplicate listener sets. No changes to theme selector UI, CSS, route notFound(), recipe data/permissions or artwork.

16.06.00.R2: CP-01 ESLint and build PASS with Next.js 16.5.1 in production mode against TEST; four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime. CP-02 completed ten GET requests (seven HTTP 200, three HTTP 404). Both real published recipe details checked core sections, guest gates, share labels, allergen warning/coverage and related bounds; allergen coverage remained incomplete for both, not a nutritional or safety certification. Six raw HTML responses emitted one early theme script and the emitted implementation passed ten isolated preference/system combinations (reused identical script evidence, not 60 distinct criteria). Home, category index, existing recipe mask and sitemap regression contracts passed.

Sergio confirmed the seven DEV checks THM-R01–THM-R07 and all five final local production-mode TEST checks THM-CP02-M01–M05 (12 operator-reported PASS observations, not 12 new distinct audited criteria). The final five cover Home/selector, published detail/theme, dynamic recipe 404/theme/reload, global 404/recovery and console. These are operator-reported manual checks; GET and isolated JavaScript are not browser hydration, first-paint or independent browser certification.

Two technical observations remain open: P16-RPC-01 (four build diagnostics, zero targeted runtime diagnostics; root cause unresolved); dynamic recipe 404 raw HTML discrepancy (both request profiles returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script; global 404 returned complete custom markup and anchor). Dynamic recipe browser functionality is accepted by the operator, but the original raw-HTML contract is explicitly NOT certified. Keep the distinction in future SEO/SSR review. Existing live multipage, empty catalogue, food data, security/accessibility and other release gates remain open. No fixtures, DB mutation, migration, production deployment, worker activation or unrelated scope changes.

Consolidation is conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next: 16.06.01 recipe-detail editorial design, following proposal/demo/feedback/approval before implementation.

No approved visual changes in this repair. Preserve Home, catalogue, categories, existing recipe artwork, header/footer and clear/dark visual identity. Prepare a recipe-detail editorial demo before code changes. The interactive cookbook direction is a separate exploratory demo, not an accepted redesign.

## Phase 16.06.01 — Recipe detail editorial V1.2 checkpoint (2026-12-16)

Entry checkpoint `00835b87909a7e4cd73de9b7c5a04368851a7127` on `feat/recipe-interactions` (local CociHub-TEST). V1.0 editorial recipe detail accepted by Sergio and Sandra after proposal/demo. Four exact implementation paths: public recipe slug page, global CSS (scoped detail rules), recipe ingredients component and new print button. Preserved original data fetching, metadata, 404, allergen warning/coverage, engagement and guest gating contracts; protected services, theme recovery, related cards and approved assets remain unchanged. Hero uses an unmasked recipe photo; original mask asset remains retained. Ingredient checklist is local view state, not persistent favorites; original scaling rules are unchanged. V1.1 widened the editorial desktop container and adjusted margins; V1.2 increased detail typography while preserving earlier CSS as an exact prefix. No Home/catalogue redesign, fabricated recipe data or new dependencies.

Operator-reported DEV acceptance DET-M01–DET-M13: 13/13 on V1.0 (header/photo, times/servings, quantity scaling/reset, ingredient checklist/progress/reset, steps, section navigation, additional info/allergens, community/related cards, sharing/printing, both themes, responsive layout and regression). Subsequent V1.1/V1.2 refinements received aesthetic feedback and final V1.2 visual acceptance. No fresh 13/13 functional run on V1.2 or independent browser regression is asserted. Keep 911 historical distinct criteria unchanged; record these 13 operator observations once without reconciling historical aggregate action/observation counts here.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS, public URL and public-key format/role guard (not full environment attestation), exact accepted paths/hashes before and after the build. Four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime; P16-RPC-01 remains open, root cause not established.

CP-02: 12 completed targeted GET requests (nine expected HTTP 200 and three expected HTTP 404); two real published recipe detail samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions control present in both. Both passed raw HTML editorial structure, anchor/print labels, initial checklist/progress, guest gates, share labels and allergen warning/coverage contracts; coverage incomplete in both (not food safety certification). Two local compiled CSS deliveries and markers verified, not computed style. Six HTML responses emitted an early theme script passing ten isolated preference/system combinations; repeated cases are not distinct criteria. Home, category index, existing mask and sitemap checks passed. Controlled local server stopped.

Dynamic unknown recipe returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 returned HTTP 404 with custom raw H1/recovery and noindex. Browser-like headers are not browser JS/hydration, first paint or visual evidence. Preserve prior operator theme/404 acceptance and the original failures. Real multipage, empty catalogue, food data, accessibility/security, final cross-browser/production-mode interaction regression and other release gates remain open.

Scope consolidation conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next approved main scope 16.07 Mi CociHub: diagnosis and proposal/demo/feedback/approval (CH-MET-001) before implementation. No fixtures, DB mutation, migration, production deployment, worker activation or full release authorization.

Accepted V1.2: editorial composition, expanded content/margins and more readable typography, Inter/Lora, existing clear/dark visual identity. Reuse shared design system; do not reopen accepted recipe detail or implement the exploratory interactive cookbook without separate approval.
