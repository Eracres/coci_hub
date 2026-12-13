# Phase 15 — Evidence index

2026-12-13. Documentary baseline `0750a0ec62a0b172dfd955481cc9ab97a247034c`. No new tests executed. Required evidence SHA-256 verified locally at preparation; historical availability is not proof of new execution. Private root `~/.local/state/cocihub/evidence/`; no raw evidence, photos or credentials committed.

## Current persistent artifacts

| Relative path | SHA-256 | Status |
|---|---|---|
| `phase15.15c-images-v3-sT28LX/image-results.json` | `c02a4a22c96eeac4c862ced3861732810c154de63df49997e584dbede10cdea2` | Verified |
| `phase15.15c-images-v3-sT28LX/coverage.json` | `0a041717d941d36f761b720e8cb830a7743f5ff5e1f2b53ae7086de06ac5e45c` | Verified |
| `phase15.15c-images-v3-sT28LX/image-diagnostics.jsonl` | `7f38b59eb7298dc9149324c9580fdd33240c14d7ca743ad5896c2079c0f14967` | Verified |
| `phase15.15c-images-v3-sT28LX/operator-reported-evidence.json` | `d4a04700560d07ba17f32523d1d0e30cb4e20078db87b3ee796d5573b458c72d` | Verified |
| `phase15.15c-images-v3-sT28LX/prior-artifact-status.json` | `64496b18cc3b4724d62ffefc603470bc4d1c42c914af41bf8264d1f95e5eca5a` | Verified |
| `phase15.15-final-f69wgc/phase15-credit-ledger.json` | `6c69af3f6502a02ed6b410f93eddcb6c65549c48c5da2dfb922451a93f749706` | Verified |
| `phase15.15-final-f69wgc/operator-acceptance-transcription.json` | `9a2bb0174b98f7b15b6ed0f61ebcd05a3000376c0dc6b9850eddb209fef89967` | Verified |
| `phase15.15-final-f69wgc/image-evidence-manifest.json` | `44423ef38e5752e99f7312678ee458fafffb58bb4b34286c8f78763a5ab4d712` | Verified |

## Private design library

`~/CociHub-Design/production-reference/` — 10 originals, 1,570,293 bytes, manifest and inventory verified; no image files copied. Rights pending.

- `inventory.json` SHA-256 `dfda3a689f564e13800df75765d58f8d6fbab1bfacd7c905d46a5877fc664c40`
- `sha256sums.txt` SHA-256 `739a88b0c3e05e1131b6b1bb0223639b6ee7cb040ffae11abdea48e5598ab825`

## Historical artifacts

| Original path | Reported digest | Availability |
|---|---|---|
| `/tmp/cocihub-phase15-regression-0qU8k4/javascript-tests.txt` | `704caa5bbcf5e1bf17412fa631dceb945a60e79b9b78dab0921165bbd9154aa5` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-regression-0qU8k4/build.txt` | `55b037be0778c52521d3d06884f54bff6d8eaf7953c665ea455c55a5563ff46a` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-regression-db-d8LDgV/acceptance.txt` | `061aed6d71591864965c9c9fc2683b1642e3d28b889bdf75ae970556436c8ecd` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-regression-runtime-OVE4RO/report.txt` | `997111950881446d80d773ea4cad1368fbc1500cd5e3b4f620e92916dc4202f8` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-regression-image-resume-lcsZj6/retained-runtime-results.json` | `6833dc06259e78d7043e617940605d77dd53a81eb395ea2437abde550b660773` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-image-integration-dHG3ho/before.json` | `57eb98c36687b321a8964a99f46f08d60172039fe074e3af13ca9ffa0f0fefa1` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-image-integration-dHG3ho/after.json` | `eaecc60905408663026b01566085299e209abae55f1e3bae7e07f3306b08c7d5` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-photo-review-9c9jtm/visual-review.json` | `85609e9b748265978e297420115a63c7df8040725266c5c050707ca7a00ba1ca` | Unavailable; historical report only |
| `/tmp/cocihub-phase15-photo-review-9c9jtm/review.html` | `4fbda05069d7511a33ab52a5f526dbbf7abf56aa30b3dd4a0b7974cd3493c805` | Unavailable; historical report only |

Original 15.15.C exit 2 and six review items remain unchanged. Current V3 observations and final ledger verified; older A/B/performance reports are operator-reported, not reconstructed originals. Additional historical evidence references remain in TEST_REGISTRY.md. New scripts must use a private persistent run directory and retain reports, not rely on /tmp. The checkpoint report and any recovered-historical copies are stored in the new private run directory identified by the operator report.

## Phase 16 — Fuselage incremental checkpoint (2026-12-13)

Entry checkpoint: `9edfebc1ec969fce0d28470cd5fba74f5c53a46c` (15.16). This is an incremental Phase 16 fuselage checkpoint, not a phase closure, release approval or deployment. Local TEST only. Historical limitations and release gates remain. New checkpoint becomes consolidated only after local commit and remote SHA match; do not infer its own SHA. Official accrued criteria remain **911/911** (842 historical + 69 distinct); zero new credits at this checkpoint, pending explicit deduplication and accreditation. 47 satisfactory operator observations across 48 entries (one V1.2 color observation resolved via CTA); not 47 distinct new tests.

Eight final source paths verified from original Git blobs and the approved generators. Latest V1.4 ESLint/TypeScript PASS; combined optimized build exit 0, 33/33 generated, compilation 3.2 s, TypeScript 28.4 s, TEST public URL verified. Build emitted three `PUBLIC CATEGORY SUMMARIES RPC ERROR` and one `PUBLIC HOME SELECTION RPC ERROR`. Operator reported 5/5 runtime checks (Home real data, categories, catalogue, sitemap dynamic routes, no new RPC messages during those checks). Cause unknown; possible prerender/request context interaction is a hypothesis only. Track as `P16-RPC-01`, non-blocking for this graphical checkpoint, review before release. No change to RPC services or permissions. No new SQL, migration, worker activation, dependency change or production access; previous 347 JS and 141 migrations are historical evidence, not rerun in this checkpoint. Not a new comprehensive accessibility, security or performance certification.

Private evidence root: `~/.local/state/cocihub/evidence/`. The following original local reports were checked for expected successful status and SHA-256 calculated at this checkpoint (not preexisting trusted digests). No private log content is committed. Manual observations retained as operator reports, no fabricated originals.

| Run | Relative report | SHA-256 |
|---|---|---|
| foundation | `phase16-theme-foundation-eEu0BU/report.txt` | `618414f8dd827d13f1866c0070f26810ad4086a7e3a026e25f09747cb8377f07` |
| header | `phase16-header-icons-X23pOA/report.txt` | `bc94125cf3df29ade25cfbcb2b1cae82098545ec3e22d16d85518ef33122a096` |
| animation | `phase16-theme-animation-fceo5b/report.txt` | `7ed8a20df5887dfeed0d94c2d5ba7c290d4ea457fc01575ab3eff3c73d92daec` |
| footer | `phase16-footer-v11-FygOoa/report.txt` | `b9dec427fa19c48df1d65b895d2bfa525b75dfb9b517aba1f232464445a6072d` |
| compact | `phase16-theme-compact-v14-EZy1xZ/report.txt` | `3ba5fc7e7e978a3a7a012f4cc7dd5b58fbaa61e9d96f9bea294c0d161388494f` |
| build | `phase16-fuselage-build-hCZTt2/report.txt` | `57461c6e19e903c68dd2bd445e7a512fc7ee659b8b0bd240cdea8f01b8513d7b` |
| CTA | `phase16-community-cta-tNKBeI/report.txt` | `a1382a63176b92de5b6ae888b6d67fe01e4162fc23ed2b289749dc6252a9dcbe` |

CTA original local report found and hashed; later footer and V1.4 byte verification also retained.

<!-- PHASE-16-FUSELAGE-CHECKPOINT: 2026-12-13 -->


## Phase 16 — Shared systems incremental checkpoint (2026-12-13)

Entry: `0be2c427b42b1fec284861be556475b2ad4522d2` (Fuselage). This section supersedes earlier next-step instructions for shared systems; historical evidence is retained. Five shared component families integrated and initially accepted in local TEST, not full Phase 16 closure or release certification. Main actions formally closed remain 0/12 pending explicit scope reconciliation; official accumulated criteria **911/911** (842 historical + 69 distinct), zero new credits. Operator-reported observations: Fuselage 47 satisfactory of 48, Systems 36/36, compiled regression 8/8; accumulated 91 satisfactory of 92 observations, not distinct new criteria. No production authorization, deployment, migrations, new dependencies or worker activation. New checkpoint is consolidated only after local commit and remote SHA equality; do not infer its own SHA.

CP-01: 13/13 source hashes before/after build; Next.js 16.5.1, optimized build exit 0, 33/33 generated, compile 9.3 s, TypeScript 13.8 s. ESLint and TypeScript previously PASS in final Feedback recovery. CP-02: operator-reported 8/8 compiled runtime checks; eight GET routes HTTP 200, status only. CP-03: 9/9 original reports indexed, failure and successful HTTP reports separately retained. `P16-RPC-01` remains open: three category summaries and one Home selection RPC messages during build (same pattern as Fuselage); no new RPC errors observed during operator runtime checks. Cause not verified. Non-blocking for this graphical checkpoint, review before release. No claim of full security, performance, accessibility or release certification. Historical release gates and evidence limitations remain.

### Systems evidence index

Private root `~/.local/state/cocihub/evidence/`. Nine digests verified against CP-03 reported manifest; two HTTP run digests calculated now. Original report bytes not committed. Failed reports retained. Manual acceptance file is a user-reported summary, not an original browser recording.

| Relative report | Exit | SHA-256 |
|---|---:|---|
| `phase16-buttons-v10-1XMyi3/report.txt` | 0 | `e2404d89caeffd803c1250cc7ce2982eaa1ec920d01e47d7af0c6c7857e11ef4` |
| `phase16-search-forms-v10-c0JiuR/report.txt` | 0 | `fdd846caa86e6cd1bc73f00aaaa626c53ccf1026ea0776a8c8ba439db349e172` |
| `phase16-cards-v10-MX9w8E/report.txt` | 1 | `b318bbe245c667d29d04f1a987f1eb0409b559f71afd904435860686010cb097` |
| `phase16-cards-v10-r1-KrwJtP/report.txt` | 1 | `22f448da2635ed1eea018d92cd9d9ad7d5d7d85af6baa998c4d98d84cbd593af` |
| `phase16-cards-v10-r2-LbGIgx/report.txt` | 0 | `9014abd980b7a2dd09ca8ecc8a2cd21217f443f1af314ef347d7893ad199f978` |
| `phase16-tags-v10-DNoHWm/report.txt` | 0 | `1dc242da84f1574287ee015c3a28af47eaab32938d201c779236439e638bba43` |
| `phase16-feedback-v10-VLgAl5/report.txt` | 1 | `bcafa35627ec840110851773afb5719a87bb27f62a1658ab2842a2cdc54a8b03` |
| `phase16-feedback-recovery-zMa1er/report.txt` | 0 | `b9c7ef962be3654257959dc2d2edfe57c0eba25880ff38050d9bbe47485b2ade` |
| `phase16-systems-build-m7QURy/report.txt` | 0 | `e61e27ee6754080dc6ad6bf05a136ee05a61ae9e56c0ec74ea26dc0e9a48dc9d` |
| `phase16-systems-evidence-MRewjs/report.txt` | 1 | `bb2a9d2d913f0b9ef40f41427980a6974ff122ae66c3c28563d64a2bc15dacf5` |
| `phase16-systems-evidence-KdnPBq/report.txt` | 0 | `df484ace01eade1eb2442edb38d37da8aadd35d3bd79040cdeb0615eeaa40d3a` |

Manual summary: `phase16-systems-evidence-KdnPBq/manual-acceptance.txt`, SHA-256 `2d952a79b1befc243f6ec8cf707c948e9dc6bd125474b96d8a523061a3bf05b0`. Documentation run and subsequent commit/remote verification report remain separate evidence.

### Final accepted source paths and SHA-256

- `src/app/(public)/categories/page.tsx` — `b768898cac8abdb36bb6ec607b8c318e249f02a9278d5485a4426a2cc94eb400`
- `src/app/(public)/page.tsx` — `8eb8a6eca0b43a4fee14f8413870cbf7d2fabbe96479e00ae3443189e54dcf75`
- `src/app/(public)/recipes/page.tsx` — `1985771c1c4133805871eaa5a9156c1904ffe9d150a8dc2021f744e482fc22b9`
- `src/app/globals.css` — `2f930d939da6687082ee14d306075db38beda98fa6d580bed404b64168501a70`
- `src/components/categories/category-card.tsx` — `acc6068ee1e07ddbdbef48534a902496d90808220a56142fc27d93c8c061d33c`
- `src/components/errors/error-state.tsx` — `2c135b6291a01ae7df513cc9ea1912050d3f21aa2edfd119505ef983ad291f83`
- `src/components/recipes/recipe-card.tsx` — `3c57e1847ed117dd51dcd6e20c0e772cf4aa5e20962ea85e2cdb60aac84206f2`
- `src/components/recipes/recipe-search-autocomplete.tsx` — `3d2dea982b8f889c4a1f16994a3352ee799d987c5170dc5547bfcedf6c079882`
- `src/components/ui/button.tsx` — `725139fa706aabc81c78f3bbc7e472fe812f1e43557679d087d297059dd08f62`
- `src/components/ui/form-error.tsx` — `12ffaa3152e0becb0d050867098580098569d07fa3da55830fadfebad7bec2f7`
- `src/components/ui/input.tsx` — `b5332bba844db6c2f6e4a66dc46904a006ff05281c7ae4a547be95ad230015fe`
- `src/components/ui/select.tsx` — `492bbdf607f6faa105c0119ddea196cd1a8fd435248a81ff70bffd3e9077897c`
- `src/components/ui/textarea.tsx` — `4c07ef05c258241aaacefeb70233bbb2940e47ee53e3c2d9baa3815567e57fbd`

<!-- PHASE-16-SYSTEMS-CHECKPOINT: 2026-12-13 -->
