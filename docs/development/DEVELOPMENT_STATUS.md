<!-- Initialized: 2026-12-02T02:25:31.562005+00:00
Technical baseline: 5ccddc65d4772f5d7e7b3d27dcc05db13904efb8 -->

# CociHub - Development Status

## Project

Professional community recipe platform.

Stack:
Next.js, React, TypeScript, Tailwind,
Supabase, PostgreSQL, Auth, Storage,
Server Actions, RPC and RLS.

Repository: https://github.com/Eracres/coci_hub
Development branch: feat/recipe-interactions
Database environment: CociHub-TEST

## Current baseline

Latest verified technical commit: dcf8d4a768a73c5c77300094169d9f71a31d104e
Registered acceptance checks: 842/842
Audit 14 credited checks: 280/280
Community audit areas validated within scope: 14/14
Production release: NOT AUTHORIZED

## Cleanup processor implementation

| Phase | Description | Status |
|---|---|---|
| A | Persistent cleanup queue | Consolidated: 18/18 |
| B | Claim, completion and retries | Consolidated: 18/18 |
| C | References and concurrency protection | Integrated TEST validation; residual external races pending release review |
| D | Technical client and processor | Validated: 26/26; processing locked |
| E | Protected internal endpoint | Validated: 16/16; locked |
| F | Orphan reconciliation | Validated in TEST, including real scheduled execution |
| G | Community service integration | Validated: 13/13 |
| H | Direct deletion protection | Validated: 28/28; processing locked |
| I | Final tests and consolidation | TEST implementation validated; release requirements remain open |

## Processor roadmap

| ID | Action | Status |
|---|---|---|
| 01 | Restore point verification | Complete |
| 02 | Infrastructure inventory | Complete |
| 03 | Public schema audit | Complete |
| 04 | Notification worker audit | Complete |
| 05 | Private schema audit | Complete |
| 06 | Community service audit | Complete |
| 07 | Image and task inventory | Complete |
| 08 | Definitive processor design | Implemented and TEST-validated; deployment scheduling pending |
| 09 | Secure task claiming | Real concurrent sessions validated |
| 10 | Reference and concurrency protection | TEST-validated; late external races remain open |
| 11 | Storage integration | Real Storage integration validated |
| 12 | Retries and idempotency | Validated within tested scenarios |
| 13 | Orphan reconciliation | Scheduled reconciliation validated in TEST |
| 14 | Direct deletion protection | Validated |
| 15 | SQL and SDK tests | Validated |
| 16 | Functional and regression tests | Validated within tested scope |
| 17 | Final validation and consolidation | TEST checkpoint; production release pending |

## Phase A - Consolidated

Migration:
20261202015505_extend_comment_image_cleanup_queue.sql

- 7 new columns.
- 6 new integrity constraints.
- 2 new processing indexes.
- 11 total columns.
- 8 total constraints.
- 4 total indexes.
- Existing RLS and permissions preserved.
- Transactional trigger tested successfully.
- SQL acceptance tests: 18/18.
- Post-test integrity indicators: 9/9.
- Final validation checks: 10/10.
- Production build successful: 33/33 generated pages.

## Historical Phase A inventory

- Pending cleanup tasks: 5.
- Processing, completed and failed tasks: 0.
- Storage objects: 8.
- Attached images: 8.
- Missing attached images: 0.
- Queued attached images: 0.
- Queued objects absent from Storage metadata: 5.
- Active publication reservations at previous inventory: 0.

Inventory values are historical snapshots, not live guarantees.

## Historical Phase A safety boundary

No automatic cleanup processor is active.
No new physical deletion permissions are enabled.
Direct deletion restrictions are not yet fully implemented.


## Phase B - Validated

Migration:
20261202022607_add_comment_image_cleanup_processing.sql

Implemented functions:

- public.claim_comment_image_cleanup()
- public.complete_comment_image_cleanup(text, uuid)
- public.fail_comment_image_cleanup(text, uuid, text, boolean)

Processing contract:

- One task per claim.
- Five-minute lease duration.
- Five maximum attempts.
- Retry delays: 1, 5, 15 and 60 minutes.
- Expired leases recoverable.
- Terminal failures retained for review.
- Completed paths retained.
- Functions owned by postgres.
- SECURITY DEFINER with empty search_path.

Validation:

- SQL acceptance tests: 18/18.
- Post-test integrity indicators: 10/10.
- All five original tasks remain pending.
- No attempts, leases or errors persisted.
- Eight Storage objects and eight attached images remain.
- No missing or queued attached image references.

Next phase: C - Reference and concurrency protection.

No physical cleanup processor is active.

<!-- PHASE-B-VALIDATED: 2026-12-02T03:10:09.541416+00:00 -->


## Phase C.1 - Validated

Migration: 20261202034016_add_comment_image_path_guards.sql

Implemented:

- Private comment_image_path_guards table.
- Three internal SECURITY DEFINER functions.
- Three reference and cleanup admission triggers.
- Deterministic path ordering and transactional row locks.
- Protection against reassociation of retired paths.

Validation:

- Acceptance tests: 12/12.
- Guarded paths: 13.
- Pending cleanup tasks: 5.
- Attached images: 8.
- Storage objects: 8.
- Publication reservations: 0.
- Missing attached images: 0.
- Queued attached images: 0.
- Guard RLS: enabled.

Next: Phase C.2 - Editing upload reservations.

Phase C.3 remains mandatory for independent concurrent
sessions and worker authorization validation.

Physical cleanup remains disabled.

<!-- PHASE-C1-VALIDATED: 2026-12-02T03:43:37.027204+00:00 -->

## Phase C.2 - Validated

Migration: 20261202063820_reserve_comment_edit_image_uploads.sql

- New private edit reservation and upload cutover tables, RLS enabled.
- Reservation RPC: public.reserve_recipe_comment_edit_image(uuid, text).
- Authenticated exact-path uploads; 20-minute validity; maximum 9 active
  edit reservations per comment, with a maximum of 3 attached images.
- Consumption trigger and extended cleanup admission guard.
- Signed upload and upload-update operations excluded from the ordinary policy.
- Edit upload service, action and UI adapted; failed upload cleanup deferred.
- SQL tests: 18/18; manual functional tests: 3/3; accumulated: 200/200.
- Post-SQL rollback: 5 intact pending tasks, 13 path guards, 8 attached
  images, 8 Storage metadata rows, no reservations, no missing/queued references.
- Cutover: 2026-12-02T06:48:03.792593Z.
- Minimum legacy quarantine deadline: 2026-12-02T08:48:03.792593Z.

The rollback inventory predates the functional tests. Keep the new test
comment and its two photographs. Re-inventory before C.3; do not assume
current counts or delete existing fixtures to restore historical counts.

Next: C.3 - Independent concurrent sessions and worker validation.
The worker remains disabled; physical deletion is not authorized.
The commit containing this record is the new baseline only after the
build, push and remote-hash verification succeed.

<!-- PHASE-C2-VALIDATED: 2026-12-02 -->

## Phase C.3 - Validated

Migration: 20261202224939_authorize_comment_image_cleanup.sql

Implemented:
- public.authorize_comment_image_cleanup(text, uuid)
- Hardened public.complete_comment_image_cleanup(text, uuid)
- Valid lease and token enforcement.
- Attached image and active reservation protection.
- Minimum legacy upload quarantine enforcement.
- Storage metadata absence required for completion.

Validation:
- Concurrent rollback tests: 8/8.
- Final authorization and concurrent commit tests: 10/10.
- Total Phase C.3: 18/18.
- Accumulated registered acceptance tests: 218/218.
- Seven audited relations retained identical row digests.

Latest observed inventory:
- Cleanup tasks: 5.
- Guarded paths: 15.
- Edit reservations: 1, with no active reservation.
- Publication reservations: 0.
- Comments: 4.
- Attached images: 10.
- Storage metadata objects: 10.
- Missing attached images: 0.
- Queued attached images: 0.
- Legacy quarantine elapsed: true.

Next: Phase D - Technical client and processor.

Worker activation remains forbidden until integrated
Storage, reconciliation and direct-deletion safeguards pass.

<!-- PHASE-C3-VALIDATED: 2026-12-02 -->

## Phase D - Validated

Migration: 20261202231533_add_comment_cleanup_worker_identity.sql

New source files:
- src/lib/comment-cleanup/processor.ts
- src/lib/comment-cleanup/repository.ts
- src/lib/supabase/comment-cleanup-worker.ts
- tests/comment-cleanup-processor.test.mjs

Validation:
- CLN-D01 through CLN-D15: PASS.
- CLN-D16 through CLN-D23: PASS.
- CLN-D24 through CLN-D26: PASS.
- TypeScript validation passed.
- Production build passed: 33/33 pages.

Total Phase D: 26/26.
Accumulated registered acceptance tests: 244/244.

Technical identity:
- Dedicated role without login or RLS bypass.
- TEST identity registered and authenticated.
- Four guarded worker RPCs.
- Original owner-only RPC permissions preserved.
- Processing blocked by database constraint.
- Storage deletion permissions not granted.

Next: Phase E - Protected internal endpoint.

<!-- PHASE-D-VALIDATED: 2026-12-03 -->

## Phase E - Validated

Endpoint:
 /api/internal/comment-cleanup/process

Implemented:
- src/lib/comment-cleanup/worker-endpoint.ts
- src/app/api/internal/comment-cleanup/process/route.ts
- tests/comment-cleanup-worker-endpoint.test.mjs
- Exact-path exception in src/proxy.ts.

Validation:
- CLN-E01 through CLN-E14: PASS.
- CLN-E15: HTTP 405, PASS.
- CLN-E16: HTTP 404, PASS.
- Notification endpoint regression: 13/13.
- TypeScript validation passed.
- Production build passed: 33/33 generated pages.

Total Phase E: 16/16.
Accumulated registered acceptance tests: 260/260.

Database changes: none.
Worker processing remains locked.

Next: Phase F - Orphan reconciliation.

<!-- PHASE-E-VALIDATED: 2026-12-03 -->

## Phase F - Validated

Migration:
20261203024613_reconcile_orphan_comment_images.sql

New private table:
- comment_image_reconciliation_history.

New private functions:
- classify_comment_image_reconciliation.
- reconcile_comment_images.

Validation:
- CLN-F01 through CLN-F16: PASS.
- CLN-F17: Real abandoned Storage upload, PASS.
- CLN-F18: Active reservation protection, PASS.
- Rollback integrity: eight identical row digests.
- Completion with existing Storage metadata rejected.

Total Phase F: 18/18.
Accumulated registered acceptance tests: 278/278.

Latest inventory:
- Storage metadata objects: 11.
- Attached images: 10.
- Active publication object: 1.
- Pending cleanup tasks: 5.
- Physical Storage deletions: 0.

The real test fixture must be preserved for final testing.
Worker processing remains locked.

Next: Phase G - Community service integration.

<!-- PHASE-F-VALIDATED: 2026-12-03 -->

## Phase G - Validated

Six source files adapted.
One automated regression test file added.
Database migrations: none.

Total Phase G: 13/13.
Accumulated registered acceptance tests: 291/291.

CLN-G01 to CLN-G10: automated tests passed.
CLN-G11 and CLN-G12: actual comment deletions passed.
CLN-G13: authenticated SQL rollback test passed.

Worker processing remains locked.

Next: Phase H - Direct deletion protection.

## Future community roadmap - 2026-12-03

High priority:
- Display the public author name on each recipe.
- Consider author avatar and public profile integration.

Future social development:
- Replies to comments, including moderation.
- Friend requests and friendship management.
- Private messaging between users.
- Privacy, blocking, reporting and notifications.

Author attribution takes priority over social expansion.

These are planned features, not implemented functionality.
Social development is deferred until the current
community infrastructure is secured and validated.

<!-- PHASE-G-VALIDATED: 2026-12-03 -->

## Phase H - Validated

### H.1 - Direct deletion protection

Migration:
20261203064209_block_direct_comment_image_deletion.sql

Structural SQL tests: 10/10.
Negative API tests: 5/5 operator-confirmed.
Post-request integrity: 1/1.

Total H.1: 16/16.

### H.2 - Restricted worker authorization

Migration:
20261203072916_authorize_comment_cleanup_storage.sql

Structural SQL tests: 8/8.
Negative worker API tests: 3/3 operator-confirmed.
Post-request integrity: 1/1.

Total H.2: 12/12.

Total Phase H: 28/28.
Accumulated registered acceptance tests: 319/319.

Worker processing remains locked.
No physical deletion is authorized yet.

Next: Phase I - Final tests and consolidation.

<!-- PHASE-H-VALIDATED: 2026-12-03 -->

## Phase I - Development checkpoint

I.1 through I.5 validated.
I.6 partially validated.
I.7 pending.

High-priority functional correction:
- Remove individual existing comment photographs.
- Preserve the remaining photographs.
- Allow cancellation without persistence.
- Register removed paths only after saving.
- Never delete Storage objects directly.
- Verify ownership and protected image delivery.
- Preserve the three-image limit.

Resume with the existing I.6 fixture.

The author attribution and future social roadmap
remain unchanged.

<!-- PHASE-I-CHECKPOINT: 2026-12-03 -->

## Phase I.6.1 - Implemented and validated

Date: 2026-12-04.

Migration:
20261204015147_enable_individual_comment_image_removal.sql

Application files:
- src/components/recipes/recipe-comments-panel.tsx
- src/app/(public)/recipes/comment-actions.ts
- src/services/recipes/recipe-comment-service.ts

Automated tests:
tests/comment-image-edit.test.mjs

New RPC functions:
- public.edit_recipe_comment_images
- public.reserve_recipe_comment_replacement_image

New checks accepted:
- Real full-capacity replacement: 10/10.
- Automated editor tests: 9/9.
- SQL security and atomicity: 10/10.

Previous baseline: 359.
New accepted checks: 29.
Accumulated registered checks: 388.

### Current phase status

| Subphase | Status |
|---|---|
| I.1-I.5 | Validated |
| I.6.1 | Validated |
| I.6.2 | Operator-confirmed browser regression |
| I.6.3 | Incomplete: deletion audit 6/10 |
| I.6.4 | Pending deterministic date formatting and avatar review |
| I.7 | Pending secure automation |
| Production release | Not authorized |

### Latest observed TEST inventory

- Comments: 6.
- Fixture comments: 1.
- Attached photographs: 13.
- Storage metadata objects: 17.
- Pending cleanup tasks: 4.
- Completed cleanup tasks: 9.
- Processing or failed tasks: 0.
- Missing attached images: 0.
- Queued paths still attached: 0.
- Fixture objects preserved: 7.
- Temporary Storage permits: 0.
- Worker processing: disabled.

### Resume point

Diagnose the final deletion of the existing fixture
through the actual application.

Do not repeat the validated editor implementation.

Complete deletion validation, remaining visual regression,
deterministic timestamp formatting and final build.

Proceed with secure automation only after the remaining
functional safeguards are validated.

<!-- PHASE-I61-CHECKPOINT: 2026-12-04 -->


## Phase I - Final TEST consolidation

Date: 2026-12-04.

Implemented and accepted:
- Individual image editing.
- Complete comment deletion and transactional queue registration.
- Deterministic Europe/Madrid timestamp formatting.
- Automatic session-bound cleanup claims.
- Persistent bounded reconciliation cursor.
- Inactive hourly reconciliation cron registration.
- Real scheduled execution and concurrent worker isolation.
- Complete processing of the seven I.6 image fixtures.

Additional accepted checks: 42.
Accumulated registered checks: 430/430.

Final regression:
- Repository automated test suite: PASS.
- TypeScript: PASS.
- Production build: PASS.

Regression executions are not counted twice.

### Latest verified TEST inventory


- Comments: 5.
- Attached photographs: 10.
- Storage objects: 10.
- Pending cleanup tasks: 0.
- Processing tasks: 0.
- Completed cleanup tasks: 16.
- Failed cleanup tasks: 0.
- Missing attached images: 0.
- Queued paths still attached: 0.
- Temporary Storage permits: 0.
- Automatic worker processing: disabled.
- Active processing release: disabled.
- Reconciliation cron job: disabled.
- Reconciliation runner: disabled.


### Next community development

- PZPUB audit completed: 15/15.
- Recipe author attribution.
- Ratings and quotas.
- Comment pagination.
- Community recipe integrity.

Do not repeat the validated cleanup implementation
without a technical reason.


## Remaining release requirements

TEST consolidation does not constitute production approval.

- The application endpoint remains locked.
- Permanent external HTTP scheduling is not installed.
- Select the deployment environment and review scheduler authentication,
  frequency, monitoring and operational shutdown before production.
- Evaluate previously issued signed upload URLs and late/in-flight uploads.
- A database expiration does not cancel an already authorized HTTP request.
- Multi-page scheduled reconciliation above 100 objects requires validation.
- Actual interrupted external deletion recovery remains to be demonstrated.
- Personalized avatar delivery requires a configured test profile.
- Review migration compatibility, quotas and security before production.

Do not enable production processing automatically.


<!-- CLEANUP-TEST-CONSOLIDATION: 2026-12-04 -->

## Audit 08 - PZPUB final acceptance

Date: 2026-12-04.
Previous verified commit: ec950e9.

Original migration:
20261201070000_make_comment_publication_atomic.sql

Evidence:
COCIHUB - ATOMIC COMMENT PUBLICATION.

- Original acceptance criteria recovered: 15/15.
- SQL acceptance checks passed: 15/15.
- Failed checks: 0.
- Expected SQLSTATE values matched.
- Intentional rollback: confirmed.
- Audited relations preserved: 7/7.
- Storage metadata preserved: true.

Previous functional publication evidence remains valid.
No functional tests or cleanup tests were repeated.

Previous registered acceptance count: 430.
Newly registered PZPUB checks: 15.
Current registered acceptance count: 445/445.

The historical baseline explicitly excluded the pending
PZPUB register. Its complete individual historical
test index remains unavailable.

No new migration or application source modification.


## Initial-release development roadmap

1. Ratings and quotas - TEST validated; release browser checks pending.
2. Comment pagination - TEST validated; release checks pending.
3. Community recipe integrity.
4. Final visual identity and user experience.
5. Final security, performance and release validation.
6. Production deployment.

The existing cleanup production-release requirements
remain mandatory and are not superseded by this record.

## Post-launch social expansion

Owner decision: 2026-12-04.

The following features are explicitly deferred until
after the initial CociHub production launch:

- Replies to comments and thread moderation.
- Full public user profiles.
- Friendship requests and relationship management.
- Private messaging, privacy, blocking and reporting.
- Notification expansion for new social events.

These features remain on the product roadmap but
are not prerequisites for the initial release.

Existing comments, moderation and notification
infrastructure remain within the current product scope.

Basic recipe author attribution remains a high-priority
initial-release feature, independently of full public
social profiles.

<!-- PZPUB-CONSOLIDATION: 2026-12-04 -->


## Recipe author attribution - TEST consolidation

Date: 2026-12-04.
Previous verified commit: 37ec9d7.

Migration:
20261204145248_add_public_recipe_author_attribution.sql

RPC:
public.get_published_recipe_author(uuid)

Implementation:
- Public recipe author service.
- Independent author attribution component.
- Integration into the existing public rating summary.
- Author name and avatar displayed before ratings.
- Initials fallback for unavailable or failed avatars.
- Existing bibliographic recipe source attribution preserved.

Validation:
- SQL acceptance checks: 15/15.
- Audited relations preserved: 5/5.
- Intentional rollback confirmed.
- Existing avatar metadata verified.
- Automated author checks: 10/10.
- Full automated regression: 220/220.
- TypeScript: PASS.
- Production build: PASS.
- Static page generation: 33/33.

Browser validation:
General browser operation confirmed by the operator. Individual browser acceptance criteria remain uncredited until explicitly confirmed.

Registered acceptance checks:
- Previous baseline: 445.
- New SQL checks: 15.
- New automated checks: 10.
- Newly credited browser checks: 0.
- Current accumulated register: 470/470.

Repeated regression checks are not counted twice.
The historical acceptance baseline remains carried forward.

No changes to profile or recipe RLS policies.
No changes to Storage policies.
No production deployment or worker activation.

Full public profiles and additional social features
remain deferred until after the initial launch.

The existing personalized-avatar verification requirement
for other application surfaces is not automatically
resolved by this recipe author implementation.


Recipe attribution implementation is consolidated in TEST.
Any uncredited browser checks remain release-validation
items, not a reason to repeat the SQL or automated suite.

Next implementation:
Audit 12 - Ratings and quotas.

<!-- AUTHOR-ATTRIBUTION-CONSOLIDATION: 2026-12-04 -->

## Audit 12 - Ratings and quotas

Date: 2026-12-05.
Previous verified commit: 5e727b0d9e29d7df76a3d697f556c2a38fb1f738
Environment: CociHub-TEST.

Migration:
20261205072250_harden_community_ratings_and_quotas.sql

Implemented:
- Maximum 60 accepted rating creations or changes per hour.
- Maximum 10 accepted comment publications per hour.
- Independent per-account and participation-kind counters.
- Fixed one-hour windows starting at the first accepted operation.
- Authors cannot rate their own recipes.
- Unchanged ratings do not consume quota or update timestamps.
- Deletion remains permitted without consuming or refunding quota.
- Failed transactions do not consume quota.
- Text and photo publications share the same quota.
- Finalized publication retries do not consume quota twice.
- Existing photo reservation limits remain independent.
- Private quota table with RLS and restricted privileges.
- Friendly application messages for PT403 and PT429.

Acceptance:
- SQL: 44/44.
- Independent concurrency: 8/8.
- Real Auth and Storage integration: 8/8.
- Automated application checks: 10/10.
- Operator-confirmed browser checks: 2.
- Total credited new checks: 72.
- Previous registered baseline: 470.
- Accumulated credited acceptance checks: 542/542.
- Complete Node regression: 230/230.
- TypeScript: PASS.
- Production build: PASS.
- Static page generation: 33/33.

Repeated regression checks are not counted twice.

The two quota browser confirmations were withdrawn from
the credited register after fixture selection failed.
The selected account owned the available published recipe.
The preparation scripts stopped before seeding quotas.
No additional accounts or passwords were changed.

QTA-V03 and QTA-V04 remain operator-confirmed only.
They are not automated end-to-end browser tests.

The real Storage integration uploaded and removed two
test objects using the restricted worker RPCs and Storage API.
Original records were preserved and two new completed
cleanup tombstones and path guards were retained.

Automatic worker processing was disabled afterwards.

The integration does not constitute a new browser test
or a new execution test of the TypeScript worker processor.

A non-TEST SQL Editor inspection showed a historical
self-rating. Its exact environment was not verified.
No historical rating was silently deleted.

TEST was independently identified using the linked
project reference and verified TLS PostgreSQL connection.

### Outstanding release validation

- QTA-V01: Browser rating quota message.
- QTA-V02: Browser text publication quota message.
- Browser photo publication quota rejection.
- Review historical self-ratings before production migration.
- Review privileged rating writes and production compatibility.
- Retain all previously registered release safeguards.

The project owner explicitly approved deferring these
visual checks on 2026-12-05.

No production migration, deployment or worker activation
is authorized by this TEST checkpoint.

Next implementation:
Audit 13 - Comment pagination.

Continue directly with source inspection.
Do not repeat Audit 12 acceptance without a technical reason.

<!-- AUDIT-12-CONSOLIDATION: 2026-12-05 -->

## Audit 13 - Public comment pagination

Date: 2026-12-05.
Previous verified commit: c16c5f5aa7cbe336277528e41e7b6642eba3484e
Environment: CociHub-TEST.

Migration:
20261205102323_paginate_public_recipe_comments.sql

Validated migration SHA256:
45c9ae448b212e32027f7f4e6b48bd5862f3899f1aa4f0fa9f59210a6fad659f

Implementation:
- Maximum 10 comments per page, enforced in PostgreSQL.
- Deterministic descending created_at and UUID ordering.
- Keyset pagination with exact timestamp precision.
- Partial index for visible comments and cursor ordering.
- Exact visible-comment total independent of page size.
- Next cursor and continuation indicator.
- Published-recipe and visible-comment restrictions preserved.
- Existing legacy RPC signature and ACL preserved.
- Legacy RPC also bounded to 10 comments.
- Dedicated pagination Server Action.
- Previous and next page navigation.
- One rendered comment page at a time.
- Page reset after comment mutation refresh.
- Lazy loading of displayed comment photographs.
- Existing ownership, editing, moderation and quotas preserved.

Validation:
- SQL acceptance: 10/10.
- Application acceptance: 10/10.
- Full automated regression: 240/240.
- TypeScript: PASS.
- Production build: PASS.
- Six implementation file checksums verified.
- Original database relations preserved: 9/9.
- Intentional fixture rollback confirmed.

Previous registered acceptance checks: 542.
New credited acceptance checks: 20.
Accumulated registered acceptance checks: 562/562.

Repeated regression checks are not counted twice.

The SQL acceptance used 27 temporary comments,
including 24 visible and three hidden comments.
Identical timestamps exercised UUID tie-breaking.
All temporary records and quota changes were rolled back.

The original inspection observed six comments and ten
attached photographs. Existing data was preserved.
Do not reset the database to older fixture inventories.

An initial read-only inspection stopped on an ORDER BY
alias error. The migration preflight completed the
missing permission and dependency checks.

The first application battery passed 6/10.
Four failures were caused by excessive escaping of
the TypeScript timestamp regular expression.

The backend expression was corrected without weakening
the tests. The final battery passed 10/10.

### Remaining release requirements

- Real browser navigation across multiple comment pages.
- Browser behavior during concurrent moderation and deletion.
- Performance measurements with large comment inventories.
- Review exact-count query cost and index usage at scale.
- Coordinate database migration and application deployment.
- Preserve all earlier release requirements.

Application tests use mocked RPCs and source assertions.
They do not establish browser end-to-end acceptance.
The initial page remains server-rendered, even while
the comment disclosure is collapsed.

No production deployment or activation.

Next implementation:
Audit 14 - Community recipe integrity.

Complete the final master-audit area before opening
the global code-quality and visual-design workstreams.

<!-- AUDIT-13-CONSOLIDATION: 2026-12-05 -->

## Audit 14 - Final technical development status

Date: 2026-12-08.
Environment: CociHub-TEST.
Linked project: vvceibaxtpljppibrwyk.
Branch: feat/recipe-interactions.
Technical baseline:
dcf8d4a768a73c5c77300094169d9f71a31d104e

This section supersedes earlier operational snapshots.
Historical records remain valid only for their own dates.

### Installed Audit 14 migrations

- 20261205144618_harden_community_recipe_integrity.sql
- 20261205152531_guard_main_recipe_image_deletion.sql
- 20261206065403_add_recipe_image_revision.sql
- 20261206070919_add_recipe_image_upload_reservations.sql
- 20261206072024_prepare_versioned_recipe_image_paths.sql
- 20261206074121_prepare_reserved_recipe_image_workflow.sql
- 20261206075721_prepare_recipe_image_cleanup_queue.sql
- 20261206081906_prepare_recipe_image_cleanup_processing.sql
- 20261206085054_prepare_scoped_recipe_image_cleanup_authorization.sql
- 20261206102957_support_versioned_recipe_image_alt.sql
- 20261207212951_guard_recipe_image_moderation.sql
- 20261207213824_prepare_recipe_image_cleanup_worker_rpc.sql
- 20261207234601_schedule_recipe_image_cleanup.sql
- 20261207235534_retire_legacy_recipe_image_mutations.sql

Total installed migrations at final verification: 139.

### Main recipe image architecture

- Server-controlled image revision and authorized snapshot.
- Unique versioned paths derived from upload reservations.
- Exact reserved uploads with upsert disabled.
- Atomic finalization with metadata and revision validation.
- Conditional ALT updates and image detachment.
- Compatible protected delivery of existing legacy images.
- Community and administrative editors using versioned workflow.
- Image mutations blocked during pending_review.
- Legacy external mutation interfaces retired.
- Recipe deletion delegates cleanup to the database queue.

### Automatic processing

The main recipe image worker uses an independent technical
identity and restricted claim/finish RPCs.

Storage authorization is bound to the exact object,
claim token, worker identity and authenticated session.

Binary removal uses the Storage SDK.
Completion also requires independent absence verification.

The protected endpoint is:

/api/internal/recipe-cleanup/process

The endpoint is explicitly restricted to CociHub-TEST.

Dedicated Cron reconciliation:

cocihub-recipe-image-reconciliation

Schedule: 0 * * * *

The Cron job discovers candidates; it does not delete binaries.

The HTTP scheduler invokes the protected worker endpoint:

node --env-file=.env.local scripts/recipe-image-cleanup-scheduler.mjs

Run it in Terminal 3, with Next.js active in Terminal 1.
The scheduler waits approximately 60 seconds between runs.
It is not a permanent production hosting solution.

### Last observed TEST inventory

| Relation or object | Count |
|---|---:|
| Recipes including the retained test draft | 6 |
| Original recipes | 5 |
| Profiles | 7 |
| Comments | 6 |
| Ratings | 1 |
| Categories | 42 |
| Recipe types | 16 |
| Tags | 0 |
| Allergens | 14 |
| Food items | 38 |
| Food aliases | 72 |
| Food keywords | 2 |
| Food-allergen relations | 39 |
| Food catalog suggestions | 0 |
| Ingredient groups | 4 |
| Ingredients | 13 |
| Recipe steps | 8 |
| Recipe-category relations | 19 |
| Recipe-tag relations | 0 |
| Recipe-allergen relations | 9 |
| Storage objects | 16 |
| Comment image objects | 10 |
| Recipe image objects | 4 |
| Profile image objects | 2 |
| Installed migrations | 139 |

Inventory values are historical observations from the
validated TEST environment, not live guarantees.

### Retained fixture

Recipe: bac7f744-6631-4089-ba1e-62b98932b32a
Status: draft.
Image revision: 15.
Image path: NULL.
Image ALT: NULL.
Finalized reservations: 6.
Completed and sealed fixture cleanup records: 6.
Remaining fixture objects: 0.

Do not recreate the fixture or repeat its cleanup.

### Latest operational controls

| Control | Last observed state |
|---|---|
| Versioned workflow | Enabled |
| Dedicated main-image worker | Enabled |
| Storage permits | 0 |
| Active runs | 0 |
| Reconciliation runner | Enabled |
| Dedicated Cron job | Active |
| HTTP scheduler | Started; idle confirmed |
| Production cutover | Not authorized |

State: t|t|0|0|t|t.

These controls refer to the main recipe image subsystem,
not to the independent comment or notification processors.

### Catalog integrity

Audit 14.5: 12/12 PASS.
No new migration or remediation required.

### Final application regression

- 26 JavaScript files, 304/304 tests passed.
- Current SQL contract: 12/12.
- Historical versioned editing compatibility: 3/3.
- Relation integrity: 29/29.
- Five operator-confirmed visual checks.
- TypeScript and local production build passed.
- Next.js 16.2.12 with Turbopack.
- Static generation: 33/33.
- ESLint: 0 errors, 15 warnings.

Five React components and five test harnesses were corrected.
All ten files were consolidated at the technical checkpoint.

### Nonblocking technical debt

- Five React Hook Form watch incompatibility warnings.
- Eight image/directive warnings.
- One ARIA role warning in search autocomplete.
- One unused test variable warning.
- Node MODULE_TYPELESS_PACKAGE_JSON advisory.

These findings are documented for future quality review.
They are not additional Audit 14 closure tasks.

### Development continuation

After the documentation-only commit has been verified:

1. Recover and reconcile the original AUD-XXX defect register.
2. Plan the global code-quality and technical-debt review.
3. Continue the agreed visual identity and frontend work.
4. Perform outstanding release validation.
5. Seek explicit production deployment approval.

Keep previously documented release requirements.
Do not start a new audit merely to repeat validated work.

<!-- AUDIT-14-CONSOLIDATION: 2026-12-08 -->


## Phase 15 interim consolidation — 2026-12-11

This dated section supersedes earlier current-status and next-action statements, without rewriting historical evidence. Technical baseline: `b6f58c1a8e9f8d117e7e10c85ee2c7ba9bc8e42f` (`feat/recipe-interactions`). Scope fixed at 16 main tasks; 11 consolidated (68.75%), with documented acceptance limitations. TEST only; production deployment not authorized.

Current technical environment: Linux Mint VM, local repository `$HOME/Escritorio/coci_hub`, branch `feat/recipe-interactions`; Node 24.21.0/npm 11.19.0 (reported). Next 16.5.1, React 19.2.4, TypeScript 5.9.3, Tailwind 4.3.3, Supabase JS 2.112.2, Zod 4.6.6, ESLint 9.39.5, RHF 7.87.0, local Supabase CLI 2.113.0. TEST project vvceibaxtpljppibrwyk; 141 migrations. No dependency or migration change in 15.11.

Latest regression 342/342 JavaScript, extended TypeScript PASS, ESLint PASS, build PASS (33/33 previously verified). Official historical credit 842/842 retained, new credits pending deduplicated reconciliation. Image static and client-side preparation consolidated in 18 files, 170 insertions/20 deletions; original PNG retained. Storage inspection passed with incomplete coverage, not full acceptance. Both original public images unchanged; third additional. No production access.

Latest technical checkpoints (verified Git history):

- 65f5789469e64f86f64d70220d36d609150b026a — dependency remediation.
- fd06180480e688edf10015e5bd9afe029529ffb4 — legacy removal.
- b9e35dc3fd2176fd1ad3b77054a71ca465a49644 — quality/accessibility.
- 1c1e1a0233a18c78697116d3541edef5c42404a3 — generated AGENTS instructions.
- c3219821437d5ef6c023be1b886b3b9dfe42b73c — AI diagnostic privacy.
- a86a3aff1090f2f68ce0d4799bdccb0bed4d79bb — search RPC.
- 4d0b4d06de20ab0382c007c4b3342851bb8740c8 — search integration.
- 0e7a0256fb08a044ca97da2b9095a705256bb495 — public performance RPCs.
- fdc1ee4c6019b18b2c097222155ca65cc5362c29 — Next performance integration.
- b6f58c1a8e9f8d117e7e10c85ee2c7ba9bc8e42f — image optimization.

Next task 15.12 (accessibility and responsive foundations), then 15.13 visual inventory, 15.14 restricted asset review, 15.15 regression, 15.16 final documentation/handoff. No aesthetic redesign until technical handoff. Terminal 3 HTTP cleanup scheduler remains stopped pending TEST worker credential verification after migration; do not infer current runtime status from Audit 14 records.

<!-- PHASE-15-INTERIM-CONSOLIDATION: 2026-12-11 -->


## Phase 15.12 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Technical checkpoint: `52052dbf19762c4c86785870b646eac6310c552e`; parent `d325385418bc8c4cb4adf0211ff9913e5292535d`. Scope remains 16 main tasks; 12 consolidated (75%) subject to successful documentary commit and remote verification. TEST only; production not authorized.

Current phase 15.12 accepted: five source files plus one new test file, 347/347 JS, extended TypeScript PASS, ESLint PASS, build PASS, operator browser baseline 6/6 and final acceptance 12/12. No dependency or migration change; 141 migrations retained. Official accredited total 842/842 retained pending distinct-case reconciliation. Previous image Storage coverage remains incomplete as recorded. Git recovery completed before inventory; cause of empty objects and truncated documents unresolved.

Remaining main tasks: 15.13 visual inventory; 15.14 restricted graphical production asset review only after explicit authorization; 15.15 regression; 15.16 documentation and design handoff. No aesthetic redesign yet. Worker credentials still require verification; Terminal 3 remains stopped.

<!-- PHASE-15-12-CONSOLIDATION: 2026-12-12 -->


## Phase 15.13 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Inventory baseline: `85743d4c359f437ef3de945e75eddee3da5f070c`. 13/16 tasks (81.25%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

15.13 accepted as static inventory/classification only. 347/347 JS evidence carried forward from 15.12, not rerun. 842 accredited retained; 141 migrations unchanged. Dossier versioned alongside living documents. Remaining: 15.14 restricted graphical production asset review with explicit authorization; 15.15 regression; 15.16 consolidation and design handoff.

<!-- PHASE-15-13-CONSOLIDATION: 2026-12-12 -->


## Phase 15.14 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Baseline: `dcc75c80b819295a54e8558e0a88d69b203b6f89`. 14/16 tasks (87.5%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

15.14 accepted within read-only/local reference scope; 10/10 originals, 10/10 previews, 40 layouts, ten screenshots reviewed. No source changes; prior 347/347 JS evidence retained (not rerun); 842 accredited retained; 141 migrations unchanged. Local library outside Git. No production writes or TEST uploads. Next 15.15 regression and targeted checks, then 15.16 consolidation and design handoff.

<!-- PHASE-15-14-CONSOLIDATION: 2026-12-12 -->


## Phase 15.15 consolidation — 2026-12-13

This section supersedes earlier current-status and next-action statements, preserving historical records. Baseline: `9d819a22d28bcead7ab78a6b113391b5355bc068`. 15/16 tasks (93.75%) upon successful local documentary checkpoint and remote verification. Scope remains fixed at 16; TEST only; no production launch authorization. Official accredited register: **911/911 (842 historical + 69 new identified criteria, counted once by test layer)**, with incomplete individual traceability of part of the historical subtotal explicitly retained. This is a cumulative register, not a single 911-test run.

15.15 complete with qualified evidence. Toolchain retained Node 24.21.0/npm 11.19.0, Next 16.5.1, React 19.2.4, TypeScript 5.9.3, Tailwind 4.3.3, Supabase JS 2.112.2, Zod 4.6.6, ESLint 9.39.5, RHF 7.87.0, Sharp 0.35.6, CLI 2.113.0. No dependency changes, 141 migrations. A/B/current performance are operator-reported results; raw historical files missing as noted. Current C image records verified from persistent private directory. Manual D 8/8. Next 15.16: final documentation, README/current-state reconciliation, durable evidence inventory, update Prompt Maestro de Continuidad and design handoff. No new task or production deployment.

<!-- PHASE-15-15-CONSOLIDATION: 2026-12-13 -->


## Phase 15.16 final handoff — 2026-12-13

This section supersedes earlier current-status and next-action statements; historical records remain intact. Entry checkpoint: `0750a0ec62a0b172dfd955481cc9ab97a247034c`. Scope: 16/16 (100%) only upon successful local documentary commit and remote verification. No application changes, new tests, migrations, worker activation or production deployment in this documentary task. 911 accumulated criteria (842 historical + 69 distinct), not a single 911-test run.

Technical baseline unchanged; 141 TEST migrations, 347/347 JS, extended TypeScript, lint zero warnings, build PASS, 27/27 SQL, 21/21 performance observations, 7/7 budgets, 21/21 image observations, 8/8 manual operator-reported. Original 15.15.C exit 2 retained; historical artifacts absent. README reconciled; design handoff and updated master prompt versioned. No source or dependency changes.

<!-- PHASE-15-16-CONSOLIDATION: 2026-12-13 -->

## Phase 16 — Fuselage incremental checkpoint (2026-12-13)

Entry checkpoint: `9edfebc1ec969fce0d28470cd5fba74f5c53a46c` (15.16). This is an incremental Phase 16 fuselage checkpoint, not a phase closure, release approval or deployment. Local TEST only. Historical limitations and release gates remain. New checkpoint becomes consolidated only after local commit and remote SHA match; do not infer its own SHA. Official accrued criteria remain **911/911** (842 historical + 69 distinct); zero new credits at this checkpoint, pending explicit deduplication and accreditation. 47 satisfactory operator observations across 48 entries (one V1.2 color observation resolved via CTA); not 47 distinct new tests.

Eight final source paths verified from original Git blobs and the approved generators. Latest V1.4 ESLint/TypeScript PASS; combined optimized build exit 0, 33/33 generated, compilation 3.2 s, TypeScript 28.4 s, TEST public URL verified. Build emitted three `PUBLIC CATEGORY SUMMARIES RPC ERROR` and one `PUBLIC HOME SELECTION RPC ERROR`. Operator reported 5/5 runtime checks (Home real data, categories, catalogue, sitemap dynamic routes, no new RPC messages during those checks). Cause unknown; possible prerender/request context interaction is a hypothesis only. Track as `P16-RPC-01`, non-blocking for this graphical checkpoint, review before release. No change to RPC services or permissions. No new SQL, migration, worker activation, dependency change or production access; previous 347 JS and 141 migrations are historical evidence, not rerun in this checkpoint. Not a new comprehensive accessibility, security or performance certification.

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

Status: icon intervention accepted; after successful checkpoint 7/7 category blocks delivered within approved scope. Phase 16 as a whole remains in progress.

## Phase 16.05 — Search and catalogue checkpoint (2026-12-16)

Entry checkpoint `819eed8569a75fabd4326f0718003c1f31ce6199` (branch `feat/recipe-interactions`), CociHub-TEST. 16.05.00 diagnostic; 16.05.B catalogue search; additional Home iconography; 16.05.C filters/order; 16.05.D responsive grid; 16.05.E numbered pagination and recovery; 16.05.F CP-01/02 build and HTTP integration. All planned implementation blocks accepted within available TEST scope; final documentation and normal local commit/push verification (CP-03) are required before the new checkpoint is authoritative. Phase 16 and release remain open.

Sergio reported SRC-M01–10 10/10, FLT-M01–12 12/12, GRD-M01–08 8/8 and final graphical acceptance 5/5 PASS; 35 explicitly numbered manual PASS observations, separate from the preceding 176 observations (211 raw reported observations if accumulated, not distinct criteria). Home illustrated cards separately accepted by screenshot; pagination screenshots and continuation approved, but no separately asserted 10/10 pagination checklist. Historical 911 distinct criteria unchanged; no duplicate credits for HTTP or isolated tests. Final graphical acceptance covers desktop without order-selector horizontal overflow, tablet, mobile, clear/dark states and browser console as operator-reported, not direct automation.

CP-01 production-mode TEST build on Next.js 16.5.1/Turbopack: compiled 16.4 s, TypeScript 17.5 s, static generation completed 33/33; ESLint and TypeScript PASS, exact eight pending source paths unchanged. CP-02 compiled local loopback server: 31/31 HTTP requests (30 expected 200, one expected 400; JSON/no-store contract), two published recipes and two cards; five invalid page inputs returned first-page data; filtered and unfiltered recovery targets followed, query preservation checked; seven order options, Home/categories/sample category/recipe and sitemap responsive to HTTP. No production deployment. P16-RPC-01 stays open: four build messages (three category summaries, one Home selection); zero during targeted runtime. Root cause not established; no full security, load or production certification.

Release gates retained: real catalogue with >24 published recipes; genuinely empty unfiltered catalogue; real category with >24 published recipes (separate gate); P16-RPC-01; historical outstanding release/security/accessibility obligations. No synthetic fixtures, DB mutation, migration, production action, dependency or worker activation. Five outstanding cultural paintings retain the approved fallback; 31 existing static WebPs, flags and panoramas preserved. No unrelated main-phase count reconciliation or release authorization.

16.05 planned scope implemented and accepted in TEST; consolidation conditional on CP-03 commit/push. Current source change set 6 modified tracked files + 2 new helpers/components; eight living documents to be updated, exact 16 paths at checkpoint. Production blocked; next 16.06 recipe detail after remote verification.

## Phase 16.06.00.R — Theme bootstrap and dynamic 404 recovery checkpoint (2026-12-16)

Entry checkpoint `0e6786b76f32370e724afe707a179a847f52dd8a` on `feat/recipe-interactions` (local CociHub-TEST). Both 16.06.00 diagnostic versions stopped on the recipe-specific raw HTTP HTML 404 contract, while two published recipe details rendered their core sections. Operator browser screenshots subsequently showed the custom recipe 404 and exposed the React inline-script warning and nonworking theme control. Preserve the two original failed reports; do not retrospectively mark the raw-HTML contract PASS.

16.06.00.R1: only `src/app/layout.tsx`, `src/lib/theme/theme-bootstrap.ts` and new `src/components/layout/theme-bootstrap.tsx` were changed. ESLint, TypeScript, 20 isolated initial theme cases, remount/storage/system handling and SSR markup checks passed. The root supplies trusted, self-contained early script source to the React bridge; the server emits it for early initialization and a fresh client mount restores the theme through the layout effect without rendering a client-inserted script. The runtime refreshes the current root and avoids duplicate listener sets. No changes to theme selector UI, CSS, route notFound(), recipe data/permissions or artwork.

16.06.00.R2: CP-01 ESLint and build PASS with Next.js 16.5.1 in production mode against TEST; four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime. CP-02 completed ten GET requests (seven HTTP 200, three HTTP 404). Both real published recipe details checked core sections, guest gates, share labels, allergen warning/coverage and related bounds; allergen coverage remained incomplete for both, not a nutritional or safety certification. Six raw HTML responses emitted one early theme script and the emitted implementation passed ten isolated preference/system combinations (reused identical script evidence, not 60 distinct criteria). Home, category index, existing recipe mask and sitemap regression contracts passed.

Sergio confirmed the seven DEV checks THM-R01–THM-R07 and all five final local production-mode TEST checks THM-CP02-M01–M05 (12 operator-reported PASS observations, not 12 new distinct audited criteria). The final five cover Home/selector, published detail/theme, dynamic recipe 404/theme/reload, global 404/recovery and console. These are operator-reported manual checks; GET and isolated JavaScript are not browser hydration, first-paint or independent browser certification.

Two technical observations remain open: P16-RPC-01 (four build diagnostics, zero targeted runtime diagnostics; root cause unresolved); dynamic recipe 404 raw HTML discrepancy (both request profiles returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script; global 404 returned complete custom markup and anchor). Dynamic recipe browser functionality is accepted by the operator, but the original raw-HTML contract is explicitly NOT certified. Keep the distinction in future SEO/SSR review. Existing live multipage, empty catalogue, food data, security/accessibility and other release gates remain open. No fixtures, DB mutation, migration, production deployment, worker activation or unrelated scope changes.

Consolidation is conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next: 16.06.01 recipe-detail editorial design, following proposal/demo/feedback/approval before implementation.

Theme/404 functional repair accepted in TEST, consolidation pending CP-03. Exact three implementation paths plus eight living documents. Dynamic raw HTML 404 and P16-RPC-01 remain OPEN; no production/release authorization.

## Phase 16.06.01 — Recipe detail editorial V1.2 checkpoint (2026-12-16)

Entry checkpoint `00835b87909a7e4cd73de9b7c5a04368851a7127` on `feat/recipe-interactions` (local CociHub-TEST). V1.0 editorial recipe detail accepted by Sergio and Sandra after proposal/demo. Four exact implementation paths: public recipe slug page, global CSS (scoped detail rules), recipe ingredients component and new print button. Preserved original data fetching, metadata, 404, allergen warning/coverage, engagement and guest gating contracts; protected services, theme recovery, related cards and approved assets remain unchanged. Hero uses an unmasked recipe photo; original mask asset remains retained. Ingredient checklist is local view state, not persistent favorites; original scaling rules are unchanged. V1.1 widened the editorial desktop container and adjusted margins; V1.2 increased detail typography while preserving earlier CSS as an exact prefix. No Home/catalogue redesign, fabricated recipe data or new dependencies.

Operator-reported DEV acceptance DET-M01–DET-M13: 13/13 on V1.0 (header/photo, times/servings, quantity scaling/reset, ingredient checklist/progress/reset, steps, section navigation, additional info/allergens, community/related cards, sharing/printing, both themes, responsive layout and regression). Subsequent V1.1/V1.2 refinements received aesthetic feedback and final V1.2 visual acceptance. No fresh 13/13 functional run on V1.2 or independent browser regression is asserted. Keep 911 historical distinct criteria unchanged; record these 13 operator observations once without reconciling historical aggregate action/observation counts here.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS, public URL and public-key format/role guard (not full environment attestation), exact accepted paths/hashes before and after the build. Four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime; P16-RPC-01 remains open, root cause not established.

CP-02: 12 completed targeted GET requests (nine expected HTTP 200 and three expected HTTP 404); two real published recipe detail samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions control present in both. Both passed raw HTML editorial structure, anchor/print labels, initial checklist/progress, guest gates, share labels and allergen warning/coverage contracts; coverage incomplete in both (not food safety certification). Two local compiled CSS deliveries and markers verified, not computed style. Six HTML responses emitted an early theme script passing ten isolated preference/system combinations; repeated cases are not distinct criteria. Home, category index, existing mask and sitemap checks passed. Controlled local server stopped.

Dynamic unknown recipe returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 returned HTTP 404 with custom raw H1/recovery and noindex. Browser-like headers are not browser JS/hydration, first paint or visual evidence. Preserve prior operator theme/404 acceptance and the original failures. Real multipage, empty catalogue, food data, accessibility/security, final cross-browser/production-mode interaction regression and other release gates remain open.

Scope consolidation conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next approved main scope 16.07 Mi CociHub: diagnosis and proposal/demo/feedback/approval (CH-MET-001) before implementation. No fixtures, DB mutation, migration, production deployment, worker activation or full release authorization.

16.06.01 implementation accepted within stated TEST scope; CP-03 commit/push pending. Four source paths and eight living docs. 16.06 design scope can be consolidated at verified checkpoint, without closing P16-RPC-01 or raw dynamic 404. No production authorization.

## Phase 16.07 — Mi CociHub editorial checkpoint (2026-12-17)

Entry checkpoint `5da9ba569639633f3329414e124da6f5de5eb1ee` on `feat/recipe-interactions` (local CociHub-TEST). Consolidate 16.07 design scope after verified documentation and clean local/remote checkpoint; not a full release sign-off. 22 accepted source paths: 18 tracked modifications, four new files; eight living documents appended separately. Preliminary diagnosis 16.07.00: 107 baseline Git blobs, five private guest routes, no live authenticated safety certification. Original application identity, public header/theme, existing auth, queries, actions and moderation contracts retained.

16.07.01 Mis recetas editorial V1.0: genuine own-recipe data, status filters and counts, search/order, card/list views and current-page state; existing published-edit server action with explicit inline confirmation. 16.07.02 Mi perfil V1.0: original welcome card, avatar/data forms and image origin controls retained; six provisional oil illustrations in one approved WebP sprite, original preset identities and gradients retained. R1 verifies exact installed files following duplicate-run STOP. R2 ranks automatic image candidates by validated session identity (per-user fallback if unavailable) and advances through inaccessible images; operator retest of PER-M09 still failed. P16-PER-01 remains OPEN/DEFERRED by operator; no claim of correction. 16.07.03 Mi CociHub V1.1: editorial dashboard, real recent recipes, four status counters and quick links, no modal substitutes; V1.0 test fixture STOP retained, V1.1 corrected test stub without changing proposal bytes. V1.2 shortened desktop fade, mobile gradient and image selection behavior unchanged. 16.07.04 editor V1.0: wider layout, thumbnail, mobile step disclosure, original help content/styles retained apart from responsive placement; approved artwork, theme-aware feedback, real inputs/actions, original save/continue/review gates, no autosave or new database query.

Operator-reported TEST browser acceptance: REC-M01–M10 10/10; PER-M01–M08 and M10–M14 13/14 with PER-M09 FAIL after R2; HUB-M01–M12 12/12 on V1.1 and separate V1.2 fade visual approval (not a fresh 12/12); EDT-M01–M15 15/15, no observations. Total 50/51 distinct operator criteria; one deferred failure. Proposals approved by Sergio and Sandra. Do not modify or reconcile historical aggregate counters here; these are phase-specific observations.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS; public URL/key format and role guard (not full environment attestation), exact accepted paths/hashes before/after. Four targeted public RPC/data diagnostic lines in build, zero in controlled runtime; P16-RPC-01 OPEN, root cause not established.

CP-02: 59 completed targeted GETs: 42 HTTP 200, 14 HTTP 307 (five unauthenticated private routes plus all nine editor-step queries to a placeholder UUID; expected session-required redirect), three expected HTTP 404. Login GET 200, no login submitted. All 31 original category WebPs + one profile preset sprite delivered byte-for-byte. Two published recipe samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions controls both present; editorial/guest/allergen contracts PASS, coverage incomplete (not food safety certification). Two compiled CSS deliveries, six HTML early-theme script checks with ten isolated preference/system cases (not distinct new criteria). Home, category index, catalogue, recipe detail, sitemap and original mask regressions passed. Local controlled server stopped. No real authenticated production browser interaction or RLS isolation verified by these GETs.

P16-RPC-01 follow-up, 2026-12-17: operator reported two public RPC console messages on localhost (Home selection and category summaries) plus the resulting Home error. Inspected shared server-client path and both catch blocks hide the original exception; neither cause nor a fix is inferred. Diagnostic V1.0 run 2T1egW: both public RPCs returned HTTP 200 in isolated DEV and production settings (42 categories, two public recipes, featured/latest 1/1); three guest localhost probes returned ECONNREFUSED, so exit 1, not a failed RPC. After starting DEV server, run jgfZoq: all four isolated anonymous read-only RPC GETs again returned HTTP 200 and all three guest localhost GETs (Home, categories, catalogue) returned HTTP 200 with expected HTML markers and no tested error markers; exit 0. Both used .env.local, TEST URL/public-key guard and DNS succeeded; source blobs, Git status/diff/index/HEAD unchanged, 22 pending paths. This is a bounded diagnostic, not equivalent to actual SSR POST RPCs, authenticated cookies, real browser console or Next prerender/request context. No new authenticated browser decision or final root cause has been reported, so P16-RPC-01 stays OPEN and must be investigated before release. No source or DB changes were made by either diagnostic. Preserve both STOP/PASS reports separately.

Dynamic unknown recipe HTTP 404 with raw marker/noindex, no raw H1/recovery anchor/early theme script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 delivered custom raw heading/recovery and noindex. Browser-like headers are not real browser execution, hydration, first paint or computed styles. Real multipage, RLS/account isolation, authenticated production saves/uploads/review transitions, accessibility/security, and other release gates remain open.

Next approved main scope: 16.08 authentication diagnosis, then CH-MET-001 proposal/demo/operator feedback/approval before changes. No fixtures, DB mutation commands, migration, production deployment, worker activation or authorization for release. No invented checkpoint SHA; record actual local/remote SHA in private checkpoint report after explicit CP-04.

CP-01/02 PASS within stated scope; CP-03 documentation and explicit CP-04 commit/push complete consolidation of 16.07 design only when verified. One deferred profile selection failure, qualified RPC/raw-404 and release gaps remain.


## 2026-12-20 — Phase 16.08 authentication consolidation and P16-RPC-01 R1

Entry checkpoint: `dc9cd3f3530251927f55462ebc423b58e948e60c`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. The 16.08 scope is accepted in TEST; consolidation is conditional on the explicit commit and verified local/remote SHA equality and clean tree. No future checkpoint SHA is presumed or production release authorized.

Operator reports: AUT-M01–M12 12/12 editorial acceptance; password recovery 6/6 real TEST criteria; successful registration/email confirmation and received password-change notification; COR-M01–M12 12/12 secure email change; ART-M01–M09 9/9 final artwork acceptance. These are scoped operator reports, not independently rerun browser or security certification. Do not double-count the 39 named criteria into earlier totals; main-action accounting still requires explicit reconciliation.

Technical evidence: initial 16.08 validation STOP (build exit zero but known RPC markers present); R1 later PASS with Node 24, Next 16.5.1, lint/noEmit/build in production mode against TEST with both experimental flags disabled, two isolated anonymous SSR SDK POSTs HTTP 200 with valid shapes, and 20 bounded guest GET contracts. R1 moves client acquisition outside the catch in the two public RPC services only. This avoids swallowing initialization/control-flow exceptions; mocks confirm propagation and existing RPC result/error behavior. No original exception type was captured. P16-RPC-01 remains OPEN (prerender symptom recovered in this bounded build; original authenticated browser incident/root cause not verified). Retain earlier STOP and PASS reports, not just the successful result.

P16-PER-01 remains OPEN/DEFERRED; original raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), authenticated production workflows, actual Google OAuth/complete-profile workflow, RLS/account isolation, accessibility/security, and other release gates remain open. No schema/migration, policy, dependency, worker or production configuration changes are authorized by this consolidation. The TEST-only password recovery and email-change capabilities stay disabled in production mode until a separate reviewed enablement/release step.

16.08.00 diagnosis PASS; .02 editorial PASS; .03 recovery TEST accepted; .04 email change TEST accepted; .05 artwork accepted; initial consolidation STOP superseded only for bounded validation by R1 PASS. 31 implementation paths accepted. Eight living documents appended separately; explicit 39-path checkpoint pending.

Next proposed main action after exact checkpoint verification: 16.09.00 admin diagnosis, then CH-MET-001 proposal/demo/operator feedback/explicit approval before implementation. Preserve accepted interfaces, original role/application checks, art and action contracts; use local TEST and read-only GitHub connector. Terminal 1 stopped for maintenance, Terminal 2 local scripts, Terminal 3 remains stopped. No fixtures or unsolicited production actions.


## 2026-12-21 — Phase 16.09 administration and native traffic TEST checkpoint

Entry checkpoint: `5e9d5ad47a10b8e1c2bde9c60f2c1f6fbc21dcd1`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. Admin shell, scoped editorial integration and initial native pageview analytics are accepted by the operator in TEST, subject to the explicit documentation + checkpoint verification. No future checkpoint SHA presumed, no production release authorized, no automatic reconciliation of the historical main-action counter.

16.09.00 bounded admin diagnosis: 81 selected Git blobs, seven guest redirects, existing isolated food-catalog query/schema tests; no authenticated authorization proof by diagnostic script. 16.09.02 A shell: operator ADM-M01–M14 PASS (14/14 reported). B1 recipes/categories and B2 ingredient/comment pagination installed with lint/noEmit PASS; additive B2 migration reported applied in TEST, R1 sidebar contrast fixed. Operator approved the editorial appearance and later reported everything perfect; individual B1/B2 real write/role/RLS cases not independently certified. Do not equate scaffold/navigation items with implemented instrumentation.

16.09.03 A: traffic V1.0 static contracts, lint and noEmit PASS; operator verified exact SQL SHA-256 and executed the additive migration in CociHub-TEST. Screenshots show 6 then 18 registered public pageviews, source counts 4+2 then 16+2, observed recipe/category ranks, 7/30/90 ranges and both themes. P16-MET-01 recoverable React hydration error localized to two SVG titles; traffic chart R1 V1.1 uses one interpolated text child in each title, preserving the rest. Six installed React SSR markup cases, lint and noEmit PASS; operator reports browser correction and persistence successful. SQL privilege matrix matches all nine expected cells; transaction-local authenticated non-admin test returned PASS: user rejected by the read RPC; admin browser reads succeeded. Operator reports control of access works. These observations and SQL screenshots are manual evidence, not independent browser/security reruns or cumulative registry credit.

P16-PER-01 remains OPEN/DEFERRED; original P16-RPC-01 authenticated incident/root cause OPEN; raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), actual Google OAuth/profile onboarding and production release gates remain open. No new build, full regression/load, direct REST authorization suite, distributed abuse protection, legal/privacy/consent determination, exhaustive editorial write/RLS or production validation certified by this checkpoint. No production migration/deployment, worker activation or legacy-key deactivation authorized.

After the explicit checkpoint is verified (clean worktree and local/tracking/remote SHA equality), proposed continuation: review remaining 16.09 dashboard operation/community requirements and whether they should be deferred as a separate approved scope; then 16.10 informational/legal diagnosis with CH-MET-001 proposal/demo/operator feedback/explicit approval. Do not assume live health/audit/active-user instrumentation or production enablement. If approved, further dashboard features must be separate increments with real data contracts. Preserve existing source/art/action contracts and all previous release obligations. Terminal 1 stopped for maintenance, Terminal 2 local scripts, Terminal 3 remains stopped. No fixtures, automatic reset, production actions or invented new SHA.


## 2026-12-21 — Phase 16.09.03 B–D: community, service health and administrative audit TEST acceptance

Entry checkpoint `8f4b4b7a6bc3e96ff1bea86aa0a93cc750077d8b`, branch `feat/recipe-interactions`. This record supersedes the earlier next-step proposal, not historical evidence. Community V1.0, service health V1.0 and administrative audit V1.0 have scoped operator acceptance in DEV/CociHub-TEST (`vvceibaxtpljppibrwyk`), with installed static contracts, lint and TypeScript noEmit PASS. Their cumulative implementation is exactly 15 unstaged paths before this documentation action (one modified admin page and 14 new paths). Three additive SQL files have been applied in TEST, not production. Eight living documents append this dated record; the new commit and push remain a separate explicit action. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This is scoped TEST acceptance, not full production, security, availability, privacy, load or regression certification. Preserve all earlier release gates and evidence, including P16-PER-01, the original P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding, authenticated workflows, responsive/accessibility, retention/abuse/privacy/consent, and production bucket/configuration/cutover/backup/worker verification. No build, worker activation, mail, production migration or deployment performed for this closure.

### 16.09.03 B — Community
- 7/30/90-day inclusive Europe/Madrid calendar periods, today partial, current profile role `user` for community contributions (not visits/sessions). Total profiles includes other roles; distinct current contributing profiles are not active users. Retained comments/ratings and created recipes are partial history, not every edit/deletion. Favorites remain unmeasured (dash).
- Operator TEST evidence: eight total registered profiles, seven role `user`. Seven days: one new user-role profile, zero contributors/interactions/recipes. 30/90 days: seven new user-role profiles, three contributors, eight interactions (six retained comments, two ratings), seven recipes created, zero hidden comments included. 30/90 captures and prior manual verification support these figures. Eight comments across the database are a different scope. Both themes and period UI accepted; grant matrix anon F / authenticated T / service_role F; simulated authenticated nonadmin rejected via restricted RPC. No full bearer-token/REST or multi-user RLS suite certified.

### 16.09.03 C — Service health
- Manual check only: web public home and fixed public logo GET to response headers, ordinary SDK Auth current user and current profile admin role, restricted aggregate RPC. No polling, uptime SLA, render-time metric, synthetic email, direct Resend delivery check or HTTP scheduler runtime monitoring. An unmeasured field is not zero or healthy.
- Operator observed public /, /recipes and /categories HTTP 200; SQL 8 profiles, 9 recipes, 8 comments, 42 categories; recent Auth login; public logo HTTP 200 image/png; Resend verified domain and historical delivered emails; TEST SMTP sending-only key. Old Resend full-access key: review dependencies before any rotation/revocation. No actual keys included.
- Live panel examples: home HTTP 200 2151/1737 ms to headers, Auth OK 114/383 ms, RPC OK 135/299 ms, logo HTTP 200 98/202 ms; development timings only, not performance baselines. Both themes, manual check, expanded aggregate lists, disabled state and re-enabled initially unmeasured observed. Grants F/T/F and simulated nonadmin rejection. Cron comments disabled, recipes enabled; configuration only, not execution. No matching local scheduler detected in operator pgrep, not a proof of absence on other hosts.
- Queues (total/pending/processing/completed/failed): comment image cleanup 20/2/0/18/0; recipe cleanup 9/1/0/8/0. Outbox: 13 total, 10 pending, 0 processing, 0 marked sent, 3 failed, 0 other, cutover record present. **Release observation: diagnose three failed notification records and pending items; no retry, deletion, activation or inferred delivery from this snapshot.** Resend historic delivery evidence is separate from the outbox.

### 16.09.03 D — Administrative audit
- Retained comment moderation events and technical image-task reopen history only, latest 20 event type/timestamp pairs sorted newest first (deterministic SQL tie ordering). Retained catalog suggestion rows with review date counted separately, not historical decisions. No actor, row IDs, recipe/comment contents, paths or prior task payloads returned. No new recorder, trigger, mutation, global audit history or reconstructed records.
- TEST elevated SQL 11 retained moderation rows: four hidden, three restored, four deleted; zero comment-image reopen and zero catalog suggestions. Madrid periods on 21 Dec 2026: 7 days (15–21 Dec) zero events and truthful empty state; 30 (22 Nov–21 Dec) and 90 (23 Sep–21 Dec) 11/11, same 4/3/4, zero reopen/catalog. Earliest visible event 1 Dec 16:23:10, latest 12 Dec 09:17:00 Madrid; full 11 visible across overlapping screenshots, descending. Light/dark accepted. No observed browser hydration/RPC/runtime errors in supplied console. Warnings retained: Firefox microtask reorder, preloaded WOFF2 and CSS not promptly used, and Next smooth-scroll attribute warning. HMR/React DevTools messages informational; defer review to 16.11–16.12 without modifying global CSS/layout here.
- Audit TEST flag 0: operator captures show audit card and activity link absent, other summary, traffic, community and service card still present. Flag 1: audit card returned with 11/11 and unchanged 4/3/4; summary/traffic still visible. No new migration necessary. Service button was not independently exercised again during this gate check. Unavailable/null/strict payload handling verified by isolated contracts, not by deliberately breaking the live database.
- SQL application initially missing (42883 / to_regprocedure NULL); local file/hash correct, `cat` only displayed file. Initial terminal attempt failed password authentication before DDL. Later TLS-verified operator psql execution succeeded (DO preflight, BEGIN, CREATE FUNCTION, REVOKE, GRANT, COMMENT, COMMIT; function exists and role matrix F/T/F). Operator transaction-local authenticated nonadmin negative test returned `PASS: usuario no administrador rechazado` after ROLLBACK. This is elevated SQL simulation of a nonadmin and successful admin browser read, not independent exhaustive session/RLS certification. Password reset/dependency impact unconfirmed; never infer or disclose a password.

### Next scope
After operator reviews the eight documentation appends and explicitly performs the 23-path checkpoint, verify clean Git status, exact parent, local/tracking/remote SHA equality and retained private evidence. The 16.09 administration implementation can then be called consolidated in DEV/TEST for the approved scope. Next: 16.10 informational/legal diagnosis with CH-MET-001 proposal/demo/operator feedback and explicit approval before implementation; then 16.11 responsive/accessibility and 16.12 regression/consolidation. Nine of twelve Phase 16 main blocks approached is scope coverage, not 75% of project completion or release certification. After Phase 16, separate security/performance/operational/production preparation and explicitly authorized deployment; subsequent social features and mobile application outside this closure. Preserve earlier open release conditions and the 3 failed outbox items. No production authorization inferred.


## 2026-12-21 — Phase 16.10: informational and legal design V1.0 acceptance

Entry checkpoint `7d2fc54c50db985f895f96cb984e20c0fcb38875` on `feat/recipe-interactions`. Scoped visual/functional DEV/TEST acceptance of the approved CH-MET-001 proposal/demo and local implementation. Operator supplied the successful 16.10 apply report (UTC 2026-12-21T20:26:14.787951+00:00) and subsequently confirmed “Todo está correcto :D” in chat following the local acceptance checklist. This is general operator acceptance; no individually itemized browser results or post-change screenshots/console were supplied with that confirmation. It is not independent certification. The exact eight implementation paths and original checkpoint are verified by the closure script. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the design scope only, not the substantive legal review or production approval. All existing release gates remain open, including P16-PER-01, original P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

### Accepted design scope
- `/about`: only the concluding call-to-action redesigned in warm terracotta/cacao for dark mode and cream/terracotta for light mode, with coherent CTA text, contrast and focus treatment. Rest of the About editorial content and links retained.
- `/legal-notice`, `/privacy`, `/cookies`: compact introductory area, cross-document navigation with current page marker, shared responsive reading layout, visible provisional-review notice and section index. Sticky index on wide screens; in-flow index on small screens; stable native hash links and return-to-top links; active section indicator. Original legal wording, section numbering and metadata retained (8 + 9 + 6 sections), with an added visible draft note. Global brand, header, footer and theme foundation unchanged.
- The general DEV/TEST acceptance followed a requested four-route, light/dark/system-theme, keyboard/focus, hash navigation/back, scrolling/last-section, document tabs/footer, mobile 320/390 px and console checklist. No individual checklist evidence or full assistive-technology result is asserted here. Broader responsive/accessibility validation belongs to 16.11.

### Next scope
After review of the eight documentation appends and explicit 16-path commit/push, verify clean Git status, exact parent, local/tracking/remote SHA equality and retained private evidence. Next proposed work: **16.11 responsive/accessibility diagnosis**, covering public, authentication, account/editorial and admin flows, viewport breakpoints, keyboard/focus, touch and contrast, then CH-MET-001 proposal/demo and explicit approval for any corrections. Then 16.12 regression and consolidation with all remaining release gates tracked. Ten of twelve Phase 16 main design blocks consolidated for their approved scope after this checkpoint (two remaining); not a measure of whole-project completion or readiness for deployment. Separate release security, performance, privacy/legal/consent, operational/data/migration and production preparation remain prior to any expressly authorized launch. Mobile app and subsequent expanded social features remain outside this closure.


## 2026-12-22 — Phase 16.11: responsive diagnosis and targeted accessibility V1.0 acceptance

Entry checkpoint `a4ed8f654e36aba28022e88785a7e71fbd8283fb` on `feat/recipe-interactions`. Scoped 16.11 DEV/TEST acceptance: representative responsive diagnosis followed by the approved 16.11.06 intervention under CH-MET-001. Operator supplied the successful apply report (UTC 2026-12-22T08:33:55.506138+00:00) and confirmed in chat, “las pruebas que me pediste estan hechas, funcionan bien”. The exact five implementation/test paths, prior 16-path checkpoint and private evidence are verified by the closure script. This is general operator acceptance of the requested manual checks, not independently observed browser/assistive-technology testing. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the scoped responsive/accessibility design work only, not full accessibility, security, legal, performance or production certification. All prior release gates remain open, including P16-PER-01, historical P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

### Representative responsive diagnosis (Firefox DEV/TEST, operator screenshots)
- Public Home at 320×568, 390×844, 768×1024 and 1024×768 in dark mode; sampled mobile navigation at 320 dark and 390 light. Header, hero, search and actions remain usable in the visible regions; at 320 the search is below the initial viewport, not evidence of failure.
- 768 light: Home CTA/footer and Mi CociHub account overview; representative 390 samples show catalogue/filter/sort/cards (light), recipe detail (dark), editor basic step/progress (dark) and admin overview (dark). No obvious horizontal overflow in the visible regions; screenshots do not prove measured full-page reflow or every interaction. Browser toolbar indicated 90% zoom, responsive mode DPR 1. Admin traffic “Sin medición” is an observed state, not evidence of telemetry malfunction or a new telemetry verification. Minor cosmetic findings (e.g. fifth recipe metric in a 2-column grid, temporary carousel image/label mismatch during a captured transition) were not treated as confirmed functional defects; carousel coherence after a settled transition remains a regression check.
- Operator expressly prefers functional/accessible responsive web over exhaustive cosmetic mobile redesign; future mobile app is separate, not authorization for an app or a reason to waive web release gates. Preserve current visual identity; no broad breakpoint or layout changes.
- Approved 16.11.06: contextual desktop account disclosure name at compact widths, Escape closure and focus restoration to the mobile admin menu trigger, and scoped Nueva receta action contrast. The remaining layout was deliberately preserved.

### Next scope
After review of the eight documentation appends and explicit 13-path commit/push, verify clean Git status, exact parent, local/tracking/remote SHA equality and retained private evidence. Next proposed work: **16.12 regression and consolidation**, with a risk-based validation matrix and actual test evidence, diagnose any failures before fixes and preserve all outstanding release gates. Verify build/route/status and metadata evidence, public/auth/account/editor/admin boundaries, existing test suites and known incident records; do not indiscriminately mutate TEST data, run migrations, enqueue/retry mail, activate workers, change environment or deploy. Request explicit approval for scoped interventions under CH-MET-001. Eleven of twelve Phase 16 main design blocks consolidated for their approved scope after this checkpoint (one remaining); not a measure of whole-project completion or readiness for deployment. Separate release security, performance, privacy/legal/consent, operational/data/migration and production preparation remain prior to any expressly authorized launch.


## 2026-12-22 — Phase 16.12.05: scoped regression and design consolidation

Technical checkpoint `ebe04667a0bfa577f562ff461e5a43a0e630ec0d` on `feat/recipe-interactions`; parent `41810664855ec10e73925eab8332f809a0314785`. This dated append supersedes earlier current-status and next-step instructions, not the historical evidence. Phase 16 design/DEV-TEST scope is accepted with qualifications. **12/12 main design blocks (100% of Phase 16 scope only) after this eight-document append is reviewed, committed and independently matched local/tracking/remote on GitHub.** Do not presume the future documentary commit SHA. No release, production deployment, full security/accessibility/legal certification or percentage of the overall project is implied.

### Regression and evidence summary
- 16.12.01 first run: initial Node STOP 348/350 on 30 indexed JS files, NEXT-A11 and SEARCH-A12; nine SQL tests inventoried, not executed. Exact two test-only repairs reproduce baseline 22/24 and corrected 24/24 targeted, then 350/350 full Node, ESLint and TypeScript noEmit PASS. Test-only checkpoint `41810664855ec10e73925eab8332f809a0314785`; no application code changed by the repair.
- 16.12.02: compiled Next 16.5.1 / Node 24 in production mode against local CociHub-TEST, opt-ins and workers off. Two anonymous read RPCs HTTP 200 (42 categories, Home total 2, featured 1/latest 1); build exit 0, static 37/37, elapsed 69.09 s, zero known RPC/prerender markers. This does not close historical P16-RPC-01.
- 16.12.03: original script STOP preserved (root canonical string mismatch despite 99/99 status expectations). Supplemental review confirmed same-origin root equivalence; /about inherits root canonical and four dynamic raw-HTML 404 profiles remained qualified. No application SEO change.
- 16.12.04 original compiled browser session: local loopback lifecycle and artifact checks PASS, zero known markers. Operator separately reported NAV-01–05, UI-01–04, USR-01–05 and ADM-01/02 PASS, later ADM-04 PASS, ADM-03 pending B2 editor appearance (17/18 across operator confirmations, not an independent automated browser suite).
- R1: DEV-only B2 gate explained legacy Ingredients/Comments in compiled mode. Isolated DEV TEST session PASS, operator confirmed editorial HTML V1.1 appearance and requested no cosmetic changes. No individually itemized 15-case DEV checklist submitted; do not infer 15/15.
- R2: exactly `src/lib/admin/editorial-b2-gate.ts` (blob `4191c5ff342c039cc834d93e2e1b5a66192571ea`) and new `tests/admin-editorial-b2-gate.test.mjs` (blob `ada6eef2e98554885e41272c3621988bd9876587`); 37 isolated gate mock cases and 387/387 full Node cases across 31 indexed JS files, ESLint and noEmit PASS. Exact commit above. B2 component styling, admin layout/service/actions, auth origin, SQL, lockfile and protected files unchanged.
- R3: fresh optimized TEST build at the technical checkpoint, compiled B2 opt-in OFF at build; two anonymous read probes HTTP 200 with same observed totals, exit 0, 37/37, 28.38 s, zero known markers. Four old product files preserved byte-for-byte, not a complete old build backup. Two elapsed values are not performance certification.
- R4: new build, runtime-only B2 opt-in ON, owned IPv4 loopback listener verified, other DEV flags/traffic/workers/mail disabled. 99/99 expected HTTP statuses (70 x 200, 15 x 307, 7 x 400, 7 x 404), zero failed checks, five known qualifications. 42 category links, 13 populated sitemap categories, 29 absent from sitemap, two published sitemap recipes. Sample genuinely empty category and filtered-empty catalogue observed. 43 public assets and 2 compiled assets byte equality. Root canonical normalized PASS; /about canonical and four raw dynamic 404 profiles still OPEN. All dynamic status codes 404, noindex checked separately; raw H1/recovery anchor/early theme element absent for recipe and category under browser and crawler UAs. No equivalence to rendered browser UI. Server stopped, Git, environment and accepted artifacts unchanged; zero category/home/all RPC/search/B2 error markers; manual session 938 s.
- Operator separately reported FIN-01–09 all PASS, “Todo funciona perfectamente :D”. This confirms the requested normal-user/admin read/navigation, role rejection, Ingredients/Comments editorial views, themes, mobile menu/console and logout in compiled local TEST. The outstanding ADM-03 B2 issue is accepted in this scope. No automated authenticated browser trace, business write/moderation/save, RLS or positive protected-storage delivery certification. Reader configuration availability is not proof of actual positive image access.

Historical registry stays **911/911 accredited, no automatic new credits**. 387 is the current Node regression execution count (350 historical cases + 37 gate tests); repeated HTTP, manual and build checks are observations, not distinct accredited criteria.

### Release conditions retained
- P16-PER-01 profile automatic background M09 OPEN/DEFERRED; original P16-RPC-01 authenticated/build incident/root cause OPEN (separate from demonstrated earlier local TEST key mismatch/401 recovery). Absence of markers in bounded tests does not establish cause.
- Route-specific /about canonical OPEN and four raw dynamic 404 HTML profiles OPEN. Root canonical equivalence confirmed, global raw 404 and dynamic status/noindex scoped checks satisfied. No SEO/raw HTML repair authorized here.
- Real multipage data (>24 published recipes for catalogue and category), genuinely empty unfiltered catalogue, wider data and write/RLS/role isolation tests, positive protected-storage delivery, live Google OAuth/onboarding/auth/security, complete responsive/accessibility/assistive-technology, performance/load, abuse, retention, privacy/legal/consent (actual operator identity/providers/transfer/rights, cookie/storage/analytics inventory and applicable consent) remain release gates. B2 compiled runtime opt-in is local TEST only, not production activation or migration certification.
- Production bucket/config/cutover/backup/worker verification and prior three failed outbox items (ten pending in earlier snapshot) remain unverified/unresolved; no retries, worker/mail activation, production SQL/migration, deploy, deactivation of legacy keys or other publication authorization. Mobile application and expanded social functionality remain outside this phase.

### Next proposed scope
After review, explicitly commit/push only the eight documents and verify exact parent, local/tracking/remote equality, clean status and retained evidence. Then prepare a separately approved release-readiness plan and risk-based sequence (security/auth/RLS, accessibility/performance/data, legal/privacy/consent, operational readiness and production cutover). Keep CH-MET-001 proposal/demo/operator feedback/explicit approval for scoped interventions. Preserve the approved interfaces and original logo/visual assets. TEST only until separately authorized; no unsolicited SQL, mail, workers or production action. Repo documentation is the source of truth; retain private evidence locally and never expose credentials or response bodies.

Status ledger: 16.12.01 PASS after repair; 16.12.02 PASS including R3 rebuild; 16.12.03 PASS WITH QUALIFICATIONS (initial STOP preserved and R4 repeated); 16.12.04 accepted in scoped DEV/compiled TEST after R1–R4 and FIN-01–09; 16.12.05 documentation prepared, consolidation conditional on exact eight-path commit/push. Main design actions 16.01–16.12 together = 12/12 after checkpoint, not a production or project readiness percentage.


## 2026-12-22 — Phase 17.01.04: release-readiness baseline consolidation

Entry checkpoint `5207e270d120bff4465149aa5c3abccece1fa6a5` on `feat/recipe-interactions`; parent `ebe04667a0bfa577f562ff461e5a43a0e630ec0d`. This dated append supersedes earlier current-status/next-step instructions, not historical evidence. Phase 16 design closure (12/12 main design blocks, qualified DEV/TEST scope) was committed and pushed, then independently matched local/tracking/remote. Phase 17.01 baseline inventory, historical review, targeted navigation and sampled image delivery evidence are accepted within their stated scopes. Documentary consolidation is conditional on review and a separate exact eight-path commit/push with local/tracking/remote verification. Do not invent the future commit SHA. No production or overall readiness percentage.

### Phase 17.01 evidence and disposition

- 17.01.01 read-only baseline inventory PASS: 31 tracked JS test candidates, 301 tracked TS/JS source files, 146 SQL migrations, nine SQL test candidates (counts only). 21 indexed prior evidence files, four accepted build products and 19 Phase 16 closure artifacts verified. 14 proposed release work items, seven P0, six P1, one P2; these are prioritization categories, not demonstrated vulnerabilities. No tests were rerun by inventory. Zero hits in the cookie-consent heuristic do not establish absence or compliance.
- 17.01.02 historical incident review PASS: 14/14 older indexed artifacts verified; older build logs contain three category and one Home generic RPC marker each, R1 build/runtime logs zero. No causal trace; separately reported authenticated symptom and acquisition-before-try R1 change retained. Literal token counts alone do not prove root cause or absence of failures. P16-RPC-01 remains OPEN (historical cause unverified), now with scoped non-recurrence evidence below. P16-PER-01 original PER-M09 FAIL and deferral remain OPEN/DEFERRED until explicit scope decision; no retest/fix.
- 17.01.03: controlled compiled TEST at IPv4 loopback 127.0.0.1:3100 and isolated DEV TEST at localhost:3000 (IPv4 loopback), all opt-ins, restricted reader, workers and mail masked. Three anonymous GETs per session (/, /categories, /recipes) returned HTTP 200 with visible marker, zero known diagnostic tokens, both owned servers stopped and Git/build/env/evidence unchanged. Operator reported RPC-01–08 PASS for DEV and compiled (manual navigation only). The original DEV report was not found; the retained later DEV session completed with zero literal markers and operator again reported absent images. Do not attribute a new independent 8/8 checklist to that rerun. No historical root-cause finding, automated authenticated trace, mutation or release certification.
- 17.01.03.R1: missing photos reproduced in reader-disabled public cards. A/B V1.0 first STOP preserved (two controlled empty 503 responses with protection headers; premature port-availability/cleanup failure, no ON leg); second STOP preserved (same two OFF results, successful ON start, first published image HTTP 200, 982770 bytes, WebP signature and protection checks valid, length_matches false, no second ON image or visual acceptance). Both attempts kept, not reclassified as PASS.
- V1.1 corrected the external validation script, not application code: bounded 15 s port-release wait; require exact Content-Length when present without conflicting framing, or a complete unambiguous decoded chunked stream without Content-Length. Missing length is recorded as null, not as matched. Reject incorrect/duplicate/conflicting lengths, ambiguous/unsupported framing or encoding, incomplete bodies and out-of-bound response sizes. No weakening of image authorization, cache or storage policy.
- Retained V1.1 actual TEST evidence: OFF and ON public Home and catalogue HTTP 200 with same two protected published recipe-image references; OFF IMG-01/02 503 with zero bytes and protection headers; ON IMG-01 200 image/webp, 982770 bytes, IMG-02 200 image/jpeg, 80415 bytes, both signature valid, inline disposition, protected response headers and complete chunked transport (identity encoding, Content-Length absent, length_matches null, framing_valid true). Two actual published objects only. Bounded port wait succeeded; owned ON listener stopped; no known RPC/search/401/dynamic-error literal tokens in either leg. No new build, source, SQL, permissions, .env or business-data edits. Technical restricted TEST reader may authenticate/refresh within ON. Reader-disabled contrast explains observed photos in this controlled session, not a diagnosis of production configuration or proof of arbitrary object safety.
- Operator independently reported visual IMG-01–04 all PASS after V1.1 (Home featured/latest photos and both catalogue card photos, anonymous Firefox private window; 71 s session lifecycle). Four visual observations of two objects, not four distinct authorized object tests or automated decoding evidence. Sampled positive public-image delivery accepted in this local TEST configuration only; P17-AUD-02 remains OPEN/PARTIAL awaiting protected and cross-user negative/positive authorization and broader storage/RLS tests.

Historical registry remains **911/911 accredited (842 historical + 69 distinct), unchanged**. Retain the former 387/387 Node, 99/99 HTTP, FIN-01–09 and 37/37 static generation as historical executions, not rerun here. Do not add RPC, A/B or visual observation counts to the historical registry automatically.

### Next scope and limits

After review, explicitly commit/push only the eight documents and verify exact parent, local/tracking/remote equality, clean status and preserved evidence. Next proposed 17.02.01 is a read-only auth/authorization/storage source and test inventory plus proposed TEST role matrix; obtain separate scope approval for that audit and any later controlled authentication, SQL, fixture, write, mail, OAuth or deployment steps. Existing accounts only when approved; synthetic isolated TEST fixtures for write/negative-access cases with explicit cleanup plan. No production, service-role bypass, publicizing private buckets, disabling RLS, new credentials, mail/worker activation or migration. CH-MET-001 explicit scope and operator approval remain in force. Phase 17 release gates remain open or not started. Preserve the accepted B2 UI and all visual assets, Phase 16 five qualifications, prior evidence and the existing design/accessibility baseline.

Status ledger: 17.01.01 PASS inventory; 17.01.02 PASS history review only; 17.01.03 scoped navigation non-recurrence (manual checklist classification retained); 17.01.03.R1 PASS sampled public reader A/B and four operator visual checks after two retained STOPs; 17.01.04 documentary appends prepared pending review/commit/push. No larger phase or release certification. 17.02–17.10 not started by this operation. P16-PER-01 remains a deferred decision, not an accepted omission.


## 2026-12-23 — Phase 17.02.02.A / A-R1: route authorization evidence checkpoint

Entry checkpoint `aebeb4a5ec5267b2868ffec1ad5351719d5c0e8a` (`feat/recipe-interactions`). This append supersedes the earlier next-step instructions, not historic evidence. Documentation closure conditional on exact eight-document review and separate explicit commit/push; not closure of Phase 17.02 or release readiness.

- 17.02.01: read-only lexical inventory of 492 versioned candidates, 30 page / 13 layout / 12 route file candidates; 8 source observations. No live security proof or vulnerability inference.
- 17.02.02.A OFF: 18/18 anonymous GET checks (4 public/login, 12 protected route exact login redirects, 2 bounded public search response/projection checks); B2/reader intentionally disabled. Operator N01–N13 and A01–A09 explicitly NOT RUN. Legacy B2 UI and absent protected images expected under OFF configuration.
- 17.02.02.A-R1 ON: same 18/18 anonymous GET checks, 0 failures, zero known literal diagnostics including B2; compiled B2 and restricted technical reader configured only on local loopback CociHub-TEST, other opt-ins/workers/mail/privileged keys masked; server stopped, ports free, accepted build/source/.env unchanged. Reader may have signed in/refreshed on browser image GETs; no positive object delivery claimed by this route script. 36/36 executions are 18 distinct route criteria repeated under two configurations, not 36 new accredited criteria.
- Operator global acceptance on 2026-12-23 except Nueva receta and Importar receta con IA aesthetics; no individual N/A/V results submitted for ON and none inferred. Existing screenshot supports the import page access/visual contrast observation only. No submitted actions/saves/moderation, AI analysis or recipe creation tested or certified.
- Preserve definitive accepted Ingredients/Comments editorial B2 V1.1 design (compact ingredients table, default 8, search/filters/pagination/dialog; comments grouped by recipe, pagination and original controls). B2 remains fail-closed by default and intentionally local TEST opt-in; its definitive hosted activation and independent SQL/RLS/RPC/role parity remain P17-AUD-03 OPEN / LOCAL TEST ONLY (P0). No production gate bypass, env change or premature removal of legacy fallback authorized.
- Proposed visual V1/V2 redesign of Nueva receta and Importar receta con IA DEFERRED per operator. Record import dark-theme contrast as OPEN visual issue; before release fix/retest or separately disposition under P17-AUD-09, without treating this as a functional or authorization failure. Preserve original actions/flows. No UI change now.
- SEC-01 inventory only; SEC-02 scoped anonymous route/access partial evidence, authenticated cases not itemized, per-object/endpoint/action/RPC enforcement unresolved. SEC-03–08 remain open, SEC-04 retains historical partial sampled public delivery, SEC-07 retains scoped B2 route/design evidence only. No raw redirect/body secrecy, cross-user access, writes, RLS, session revocation, OAuth, mail, Storage policies or release certified.
- Prior 911 accredited criteria unchanged. Retain all 14 release work items and five Phase 16 SEO/raw 404 qualifications; P16-RPC-01 cause OPEN, P16-PER-01 OPEN/DEFERRED. No production authorization.

### Next approved-for-planning scope (not execution authorization)

17.02.02.B: plan controlled cross-user isolation (SEC-03 / P17-AUD-01/02). First review existing TEST fixture availability and actual app/policy contracts without exposing identifiers or secrets. Proposed matrix: existing two distinct normal TEST accounts A/B; known, explicitly authorized fixture owned by each; positive own access and negative other-user access, distinguish public vs nonpublic; validate read route, action/RPC and applicable row/object policy separately. No guessed or arbitrary IDs, production data, service-role shortcut, privileged credentials, session material in evidence, writes, SQL, file upload, account creation or policy changes without separate approval. If fixtures are missing, propose minimal isolated fixture setup and reversible cleanup plan first. Use separate private browser sessions; stop on unexpected access, retain only redacted result metadata. Record real itemized results, not assumed PASS. SEC-04, SEC-05/06, SEC-07/08 remain later scoped gates.


## Fase 17.02.02.B — consolidación GOLD (propuesta documental; no release approval)

- Checkpoint técnico/documental de entrada: `ac0c6726a028526cb4d6d7bf5ff2c5acb8e47f05`. Se conservan 911 criterios históricos y las 14 puertas de publicación sin recontar casos ni declarar cierre general.
- GOLD-0: favoritos fuera del alcance inicial por decisión del operador; N/A, no PASS ni prueba de ausencia.
- GOLD-1: 22 casos core ejecutados (6 INFO, 6 PREP, 4 TIME, 6 ALLERGEN) y 8 restauraciones lógicas. Tags no ejecutados (6+2), sin control visible; sincronización automática de alérgenos pendiente.
- GOLD-2: 30 casos PASS y 2 QUALIFIED por P0002/HTTP500 exacto al comentar borradores. STOP original y evidencia de recuperación conservados. G2-07..10 NOT RUN; ciclo de vida/notifications no certificados.
- GOLD-3.1: 28 PASS/5 QUALIFIED, lecturas y metadatos limitados. GOLD-3.2: 45 PASS/10 QUALIFIED, fixtures de imágenes y sesión acotada. GOLD-3.3: 23/23, rutas HTTP y cookies SSR con PNG exacto; sin revocación global o JWT obsoleto. GOLD-3.4: 59 casos aislados del código con mocks + 16 reales (31 peticiones, cero escrituras de negocio). No confundir mocks con integración de workers/proveedor.
- GOLD-4: plan de alcance exacto aprobado localmente y confirmado mediante fingerprint SHA256 de snapshot actual. Eliminación lógica de C, archivo y eliminación de PC, eliminación de A/B y comprobaciones de ausencia/cascada y metadatos efectuadas. No continuidad histórica de UUID acreditada. No borrado físico de Storage, ni consulta directa de colas, catálogo efectivo o ejecución de workers; candidatos de limpieza esperados por código únicamente, pendientes de verificación.
- Evidencia privada de plan: `phase17-gold4-plan-v10-byi92_j4/report.txt`; aplicación: `phase17-gold4-apply-v10-jrunw0mr/report.txt`. Conservar STOPs, informes, manifests y calificaciones originales sin reescribirlos.
- SEC-01 inventario; SEC-02 parcial. SEC-03 sigue OPEN por tags no vacíos, alérgenos automáticos, ciclo de vida restante y contrato HTTP500. SEC-04 parcial, reservas/upload/delete negativos y catálogo/Storage/limpieza física pendientes. SEC-05 parcial, expiración real, JWT obsoleto y revocación global pendientes. SEC-06 proveedor real/registro/recuperación/correo NOT RUN. SEC-07 worker habilitado/claim y acciones restantes OPEN. SEC-08 catálogo efectivo SQL/grants/RLS/mutaciones y roles técnicos OPEN.
- P17-AUD-02 OPEN/PARTIAL y P16-RPC-01 OPEN; P16-PER-01 OPEN/DEFERRED; conservar calificaciones SEO/raw 404 y B2 producción no autorizada, contraste de importación y estética de creación/importación diferidos.
- Siguiente: revisión de propuestas de los ocho documentos, commit/push documental solo con autorización específica, y decisión de cobertura/riesgo de los gates pendientes. No release ni activación de producción aprobadas.


## Phase 17.02 — RED-3.1 comment HTTP contract and TEST ledger (2026-12-30)

- RED-2 captured scoped effective catalog metadata (28 expected observations; zero review candidates in the three reported heuristics). Metadata is not exhaustive runtime RLS proof.
- RED-3.1.R2–R5: five absent migration ledger versions; seven body fingerprints classified (one exact, six CRLF format matches), not historical execution or semantic equivalence proof. Official CLI R5 registered the five versions without migration replay: 146/146, existing ledger rows unchanged; CLI statement arrays nonempty, not exact payload hashes.
- RED-3.1.R6.R1: TEST only, exact `public.add_recipe_comment(uuid,text)` guard changed from P0002 to PT404; function OID and metadata preserved, previous 146 ledger rows unchanged, one exact new record `20261229001500`, total 147/147. Application mapper accepts PT404 and legacy P0002. Focused Node regression 11/11 and accepted compiled TEST build passed.
- RED-3.1.R7.R1: direct PostgREST live matrix 3/3 PASS. Draft owner A and foreign B each HTTP 404/PT404 with exact source denial; guest HTTP 401/42501. Sampled owner/admin fixture snapshots unchanged, public/admin comment controls empty. Exact disposable A draft logically deleted with scoped absence checks; 71 Auth/Data attempts, 5 business attempts (create, three denied calls, delete).
- This closes the sampled draft-comment HTTP error-contract correction only. Earlier GOLD-2 HTTP500 FAIL/QUALIFIED and all historic STOP evidence remain unchanged (including RED-3.1 R7 V1.0 operator-reported pre-dispatch pin typo). No positive published comment regression, notification/quota verification, hidden policy proof, production parity, physical Storage/queue cleanup or release assurance.
- Private evidence (relative to local CociHub evidence root): `phase17-red31-ledger-cli-v10-vhduwdrn/report.txt`, `phase17-red31-comment-contract-apply-v12-0qgv3t7d/report.txt`, `phase17-red31-runtime-v11-ojsyajg3/report.txt`. R7 manifest SHA-256 `2b8f9e0048426d2faf5e7c6476a46e49c2a6e47a6aa35df59a065c76ec557427`; report SHA-256 `33927d94b5e8702eb3304bb92be64ffdda47dc1ddc58d9a03996ccb51e79da93`. R8 Git consolidation is documentary and exact three-file patch only, without rerunning SQL/Auth/Data or tests.
- 911 historic criteria and all 14 release gates preserved; no double accreditation. SEC-02 partial, SEC-03..08 OPEN/partial. Historic qualifications on nonempty tags, automatic allergens, remaining lifecycle, object reservations and physical cleanup, real browser/JWT and provider/mail, admin/worker and effective direct policies retained. Next: grouped RED-3 residual scope (review required, no blanket authorization), then RED-4 disposition/consolidation. No PROD activation or deployment authorized.


## Phase 17.02 — RED-4 / BLUE residual campaign consolidation (2026-12-30)

- Status: RED-3.2 BLUE-A–E scoped campaign executed and consolidated; RED-4 documentary disposition complete if Git checkpoint verified. Phase 17.02 is **OPEN/PARTIAL for release authorization**, not a blanket security PASS. Continue subsequent non-production phases with residual blockers tracked; no release gate waived, closed or assumed N/A by this disposition.
- BLUE-A: 118 expected scoped catalog observations, one read-only SQL request. Named role/table/column/function grants and policy shapes, not all effective RLS behavior. Corrected comment HTTP contract and 147/147 migration baseline retained.
- BLUE-B original STOP: two read-only calls, zero matrix dispatches; B.R1 reproduced read-only invoker mismatch with separate normal SELECT and role canary. B.R2: 38 PASS / 4 NOT RUN (nonempty tag controls absent), four SQL calls, one intentional-abort matrix and independent scoped rollback; direct recipe/group boundaries and automatic allergen detection, overlap/removal, hidden rows sampled.
- BLUE-C: 81 PASS / 2 NOT RUN (null avatar baselines), five SQL calls, one intentional-abort matrix; profile, image reservation/finalization/delete helper and comment image boundaries sampled; no fabricated Storage metadata or actual object writes; salted scoped profile digest unchanged.
- BLUE-D: 54/54 PASS (40 required + all 14 conditional community controls), six SQL calls, ten Auth/Data/Storage attempts and four persistent synthetic fixture operations. Actual one PNG upload/finalization; seven positive review transitions and six transaction-local pending notification events. Nonempty rating/comment invisibility on reopen and visibility on republication; intentional rollback with independent scoped fixture/profile/quota/dependency/queue digest verification. No committed review transitions or actual notification delivery.
- BLUE-E: 9 PASS + 12 QUALIFIED, five read-only SQL calls, 35 API attempts, 12 actual Storage operation attempts (eight HTTP400, four HTTP200 empty deletion results); scoped draft/reservation/metadata unchanged and exact restricted reader PNG bytes before/after each operation group. Separate admin delete approved: exact BLUE-D draft logically absent, scoped dependencies/outbox absent, finalized reservation retained, one recipe_deleted pending cleanup row with future grace period and same actual retrievable PNG at observation time. No physical deletion or worker claim/delivery certification; do not infer current queue state.
- Totals kept distinct: BLUE-A 118 catalog observations; BLUE B/C/D/E 182 PASS, 12 QUALIFIED, 6 NOT RUN across 200 reported case/control labels. Prior diagnostic/STOP and RED/GOLD observations retained, not counted again. All 911 historic criteria and 14 release gates preserved, no new accredited criteria. SQL role/claim simulation is not live PostgREST JWT/app UI; scoped rollback is not DB-wide snapshot.

### Explicit residual gate ownership / before-release obligations

- **SEC-01 — UNCHANGED:** Retain existing evidence and original gate state; no new entrypoint checks accredited.
- **SEC-02 — PARTIAL:** Existing route/action and RPC authorization evidence retained; BLUE A adds effective named grants and BLUE B/C sampled direct/SQL action boundaries. Remaining route/action and UI bypass closure still requires reviewed evidence.
- **SEC-03 — OPEN/PARTIAL:** BLUE B sampled direct recipes/groups and automatic allergen detection/overlap/removal; BLUE C sampled profile RPC boundaries; BLUE D seven review transitions and nonempty comment/rating visibility in a rolled-back SQL matrix. Nonempty tags NOT RUN (4 distinct BLUE B cases), actual application/JWT lifecycle and wider authorization not certified. Avatar reset NOT RUN for 2 null baselines; no fabricated controls.
- **SEC-04 — OPEN/PARTIAL:** BLUE C reserved upload permission controls; BLUE D real A PNG finalized; BLUE E reader bytes and actual scoped Storage operation observations plus pending cleanup registration. Retain 12 QUALIFIED (not exact denial-code PASS). Physical image deletion, worker authorization/delivery and remaining real comment-photo/profile image edges remain open; coordinate 17.03/17.07.
- **SEC-05 — OPEN/PARTIAL:** Keep prior same-user session/local refresh/logout and compiled SSR evidence. Real browser expiration, stale access JWT semantics and global logout still require exact safe TEST contract and evidence before release; no assumption of instant JWT invalidation.
- **SEC-06 — OPEN/PARTIAL:** Mock origin/OAuth/OTP validation is not real provider or mail. Actual registration, onboarding, recovery/OAuth and redirect checks need approved isolated TEST accounts and delivery/provider configuration; coordinate with 17.07, before release.
- **SEC-07 — OPEN/PARTIAL:** Sampled admin aggregate/B2/catalog authorization and transaction-local outbox evidence retained. Enabled worker execution, claim/permit boundaries, delivery and retry behavior, remaining admin actions and hosted parity remain open; coordinate 17.07/17.08. Never activate global workers solely for this consolidation.
- **SEC-08 — OPEN/PARTIAL:** Effective TEST catalog and bounded SQL role/claim tests retained; not full policy semantics, JWT issuance, all role/column grants or operational technical-worker assurance. Direct/operational residuals remain tracked before release.
- Owner disposition: remaining work is tracked, not accepted as a security risk waiver. Nonempty tags, positive avatar reset and unsampled actor/action edges require a safe nonempty control or a separately approved release decision; no catalog creation merely to change a NOT RUN label. Real provider/session cases require independently reviewed TEST scope. Physical cleanup (including GOLD-4 and BLUE-E) requires fresh queue/object scope and separate worker authorization; no global queue claim, automatic replay or cleanup as part of this checkpoint. Use the existing P17-AUD-01..14 gate inventory without changing its prior status.
- Evidence integrity: local private artifacts and exact linked manifest/report hashes verified; BLUE-E previously reconstructed BLUE-D dispatch from memory-only live fixture identity. This consolidation does not reconstruct historical SQL using credentials or replay runtime matrices, nor independently observe the present hosted DB state.
  - BLUE-A: `phase17-blue-red32-authz-catalog-v10-0c3ueb8s/report.txt`; manifest SHA-256 `22f533abd4115b71494f3739be0b75eb272f13fd3ccdcad4468cd67da151b294`; report SHA-256 `e798e123b30e0898f6f282062cf7540b4be174261a9e7d7e0281b7710b8a0838`.
  - BLUE-B initial STOP: `phase17-blue-red32-rollback-v10-j_i0766a/report.txt`; manifest SHA-256 `84264533dbb5b54002f7fb8c737effc081695d676c01a6ea7bb063a18badd0ab`; report SHA-256 `9d325e178e03c9a81e3831b0e9a48c187f0e4696f3915acb04d8c1d47b441212`.
  - BLUE-B.R1: `phase17-blue-red32-invoker-diagnostic-v10-ik_d6ihj/report.txt`; manifest SHA-256 `62a3849b8188dc390f36980c6dbec868ee9a10884c0d48d2b0152ada99bb25bb`; report SHA-256 `c0fc500c04fa1c55b1a6c01954b4d885a446601a8f32d872350fe07d510a5fe0`.
  - BLUE-B.R2: `phase17-blue-red32-rollback-v11-umbq5qvl/report.txt`; manifest SHA-256 `ea06394123278d646c9d6951a056d7210d014895ffd2cb740071d40a481ef480`; report SHA-256 `341d93466a37163c0f848130eba682fb249ac99621e2186152976921d614466b`.
  - BLUE-C: `phase17-blue-red32-profile-images-v10-y6ic4h27/report.txt`; manifest SHA-256 `89ad36dd7c38aa2dc18fe3dfd5347066f8184d355aa97368d8b1b21ac985ba7d`; report SHA-256 `a68852c88aae8df7f1b9f9a1227672ff80cf91d4acd5abfc30b328a7024323ba`.
  - BLUE-D: `phase17-blue-red32-lifecycle-v10-4j8nppsr/report.txt`; manifest SHA-256 `9fd5667fe03505886a53d0c916baac5ba4d6c2386a6ed8b46616476b19e34d8d`; report SHA-256 `990c8956ffbf3e4ecbdacc470840cdd98efe6109ca67bfa53922ca0a29608e18`.
  - BLUE-E: `phase17-blue-red32-storage-v10-5vsk6iu2/report.txt`; manifest SHA-256 `cd82e0b95fc0f9b0ab236a65c97640665afa138ba482d0bcecdac41429dc0fcc`; report SHA-256 `5ae0f76294855185c291726cb42ba1974b691a6ea3f80d52f776617eb970305d`.
- Next action: proceed with phase 17.03 planning/activity and carry the above obligations into 17.03, 17.07 and 17.08 where relevant, while keeping phase 17.02 residual release blockers visible. Fresh verification required before any release decision or production activation. No deployment authorized.


## Phase 17.03 — GREEN Storage campaign consolidation (2026-12-30)

- Status: GREEN-A through GREEN-C.R3 scoped campaign executed; GREEN-D documentary consolidation only. Phase 17.03 remains **OPEN/PARTIAL for release authorization**; no gate waived or production activation authorized. Phase 17.02 residual gates retained.
- GREEN-A: one read-only inventory. Four bucket configurations matched; 30 object metadata rows, 22 attached and eight unattached with nonterminal cleanup queue coverage (five recipe, three comment). No sampled unattached object outside active reservation/nonterminal queue, missing local metadata or queue/reference conflict. Counts describe the sampled scope, not provider bytes or current state.
- GREEN-B.R1: 29/29 PASS, three SQL attempts, one deliberate-abort matrix and independent scoped rollback; role/claim simulation, private path claim, lease, retry and terminal failure boundaries. No committed queue processing or live global claim. Earlier V1.0 predispatch artifact-set STOP operator-reported; sole CLI auxiliary directory preserved, not reclassified as evidence.
- GREEN-C V1.0 credentials STOP operator-reported; V1.1 one read-only attempt, zero API/claim, snapshot mismatch STOP preserved. R2 one read-only diagnostic: only recipe reconciliation_schedule digest changed. No historic cause inferred.
- GREEN-C.R3: reviewed scheduler source/grants, enabled singleton, 543 completed sweeps (12 scanned, seven protected, five already queued, zero queued/noncanonical); exact fresh schedule-only reference explicitly approved, not ignored. R2 schedule digest matched. Four SQL, ten API, one exact-path claim; real worker and independent reader sessions. Exact synthetic PNG bytes before removal, one authorized Storage deletion result, exact Object not found afterward, same-session finish. Independent scoped postflight: one exact object metadata row absent, queue completed/sealed, reservation retained, active run/permit empty, unrelated digests unchanged; both local logouts accepted.
- Postflight sampled inventory: recipe-images 11 metadata rows, seven attached, four pending cleanup; recipe queue nine completed of 13. Comment-images 15 metadata rows, 12 attached, three pending cleanup; comment queue 18 completed of 21. Seven remaining pending objects at sampled time, not approved for deletion. Do not treat those counts as current or replay historical dispatches.
- Limits: administrative exact-path claim/permit and active_run orchestration, not the public global dispatcher or actual application worker route. No broad queue processing, comment worker activation, direct storage.objects DML or physical-media erasure proof. Prior GREEN-B rollback and GREEN-C real operation are different evidence types, not duplicate or newly accredited criteria. No independently reconstructed raw postflight contract, claim SQL, credentials, IDs, paths, or response bodies; retain exact sanitized artifact hashes and report markers.

### Explicit residual gate ownership / before-release obligations

- **17.03 — OPEN/PARTIAL:** Scoped GREEN Storage campaign completed. One exact BLUE-E object removed; no global queue processing or blanket cleanup certified.
- **SEC-04 — OPEN/PARTIAL:** One restricted-worker Storage delete and independent reader absence verified; other image objects and comment/profile image edges remain open.
- **SEC-07 — OPEN/PARTIAL:** Private-path rollback and one same-session worker finish observed; actual application worker route, global dispatcher, comment worker activation, delivery and retry behavior remain separate.
- **SEC-08 — OPEN/PARTIAL:** Scoped effective grants and worker policy markers retained; not full policy semantics, whole catalog, or operational authorization closure.
- **SEC-02/03/05/06 — UNCHANGED:** Retain the BLUE-F residual gate states without waiver, including lifecycle/action/UI, tags, sessions, provider and mail cases.
- **P17-AUD-01..14 — RETAINED:** All 14 historical release gates and 911 historic criteria retained; new observations are not new accredited criteria.
- Other GOLD/BLUE cleanup objects, remaining real comment-photo/profile image cases, actual worker route and operational delivery remain separately tracked for 17.03/17.07/17.08 as appropriate. Fresh scoped authorization and read-only preflight required; never activate global workers or delete other objects merely to reduce counts. No production authorization.
  - BLUE-F: `phase17-red4-blue-consolidation-v10-1nm4eydy/report.txt`; manifest SHA-256 `5670165081ccbc63a4f22219342b9a2d6175ec466d663bf180082063f5dc6b47`; report SHA-256 `e01da225efc4e07864b0aa879b7d7257e9a207321f9543f53df2d8c82d93f72a`.
  - GREEN-A: `phase17-green-storage-recon-v10-za82gt6v/report.txt`; manifest SHA-256 `f687bf53f8c966bb55d5924d348c407a6aef21021e219effa9c5d9dbd5ef884f`; report SHA-256 `42552347ada9e2d1d83e28489e98e32d564d6aedf705479f11e7e3605d6f4399`.
  - GREEN-B.R1: `phase17-green-storage-worker-rollback-v11-_e7u8oct/report.txt`; manifest SHA-256 `5833c16b30beee11e41dcc89d768fef69d53b689dec429fa09cc1a564f537908`; report SHA-256 `4da66407971188359341602e3d528efa5cade550d004ea59a64df5061ebd129f`.
  - GREEN-C.R1 STOP: `phase17-green-storage-scoped-delete-v11-4x3xbyj6/report.txt`; manifest SHA-256 `68a8bf7c5e12bc0d9b1af58ff2d7b2e493a23937f834a613d4ad50c1fd0fe546`; report SHA-256 `5721e5059f30a6e95ccab8412f2452c88c3e4b685a2ceff9f85d3c1571a2f89a`.
  - GREEN-C.R2 drift: `phase17-green-storage-drift-diagnostic-v10-czo3bxyf/report.txt`; manifest SHA-256 `672555b61c4c13c4fec40f1079dbbfe5131ebd6039dca0de3aae5654863979bb`; report SHA-256 `9c5efd09b97d86b9ca78ff802c690dfd48604adc73b367ae819783c9c3794e8d`.
  - GREEN-C.R3: `phase17-green-storage-scoped-delete-v12-2rf72zkf/report.txt`; manifest SHA-256 `5dd5811fa570a7d819a46ae4f8c37a1330d374362d6bf9b4b024138d4b57f60c`; report SHA-256 `e36371fde9e7eb586a30b255e09cf19b81ce434e47694ca5963e95b003d3e495`.
- Next action: review the documented phase 17.04 scope and proceed with its non-production plan while retaining all explicit unclosed security/release obligations. No automatic release, deployment or new live tests authorized.


## Phase 17.04 — SILVER performance campaign consolidation (2026-12-30)

- Status: SILVER-1 static reconnaissance, SILVER-2.R1 sequential compiled baseline and SILVER-3 paced TEST observations executed; SILVER-4 documents these results. Phase 17.04 remains **OPEN/PARTIAL for release authorization**. No measured functional failure or confirmed optimization defect requiring source change was identified; no speculative source/index/cache repair or new runtime rerun.
- SILVER-1: exact GREEN-D checkpoint, prior historical P16-RPC-01/17.01 evidence, source inventory (301 application, 3 config, 147 migration, 41 test candidates), accepted build manifests and eight static proposals. Lexical candidates and compiled manifests do not prove runtime cache or historical cause.
- SILVER-2 V1.0 preflight UnsupportedOperation reported by operator, no attempt directory observed by V1.1; text r+ on nonseekable TTY reproduced locally, corrected independent TTY input. Not independently instrumented historical network absence. V1.1: 20/20 HTTP 200, 65 observed intercepted public fetches, no retained diagnostic markers; source-reviewed guard and compiled TEST credential masking.
- SILVER-2 route median / first total / repeat median (milliseconds): HOME 259.95 / 3320.75 / 252.37; CATEGORIES 144.93 / 140.03 / 156.53; CATALOG 267.17 / 552.6 / 246.25; SEARCH 203.09 / 475.91 / 197.17. Home first request 3320.75 ms; 2 fetches each sample; categories 1, catalogue and search 5 each. Repeat latency is not cache-hit proof.
- SILVER-3: 37/37 HTTP 200 (one warmup plus 36 measured, 12 per ceiling), 119 observed intercepted fetches (2 warmup, 39 per level), zero HTTP errors/cancellations and zero retained diagnostic markers; 510 ms minimum between starts, no retry. Exact two-result catalogue and one-result filtered search controls unchanged. Warmup total 1870.10 ms.
  - Ceiling 1: peak observed overlap 1; n=12, full-response p50 232.48 ms, p95 nearest-rank/max 609.83 ms; sampled sum RSS peak 258.21 MiB, stable-process CPU deltas 1.05 s.
  - Ceiling 2: peak observed overlap 1; n=12, full-response p50 168.63 ms, p95 nearest-rank/max 237.07 ms; sampled sum RSS peak 283.23 MiB, stable-process CPU deltas 0.59 s.
  - Ceiling 4: peak observed overlap 1; n=12, full-response p50 183.66 ms, p95 nearest-rank/max 248.79 ms; sampled sum RSS peak 297.41 MiB, stable-process CPU deltas 0.61 s.
- Across SILVER-2/3: 57 successful local loopback GETs including one SILVER-3 warmup, 56 non-warmup samples, 184 instrumented fetches; these are distinct scoped observations, not new accredited criteria. All levels actually realized one request in flight; **concurrency 2/4 NOT ATTAINED** at approved pace. No rate increase, capacity, memory leak, SLA or broad performance conclusion. Small samples and order/warmup effects; RSS sums can double-count shared pages.
- Catalogue PAGE2 and genuinely empty unfiltered catalogue NOT RUN (only two published records), no real browser/CDN, embedded-image load, authenticated/per-user performance, production stress, SQL EXPLAIN/index changes or full cache/egress proof. First body byte is a TTFB proxy only. Intercepted fetches are not all backend/network traffic. No application write authorized, no SQL/business mutation or worker/mail/analytics dispatch by harness. No current hosted-state or database snapshot assurance.

### Explicit residual gate ownership / before-release obligations

- **17.04 — OPEN/PARTIAL:** SILVER campaign measured and documented; low-rate local compiled TEST observations only. No confirmed defect justifies a code/index/cache change now. Capacity and cache behavior remain unresolved before release.
- **P17-AUD-04 — OPEN:** Historical P16-RPC-01 cause remains unknown; sampled public requests showed zero retained diagnostic markers. No causal trace or authenticated reproduction, no root-cause attribution and no closure.
- **P17-AUD-08 — OPEN/PARTIAL:** SILVER-2/3 public runtime latency sampled; all configured levels realized peak overlap 1. No real parallel-load capacity, representative data volume, cache-hit, browser, CDN or SLA certification. Future separately approved concurrency/representative-dataset/cache evidence required before release.
- **P17-AUD-07 — OPEN/PARTIAL:** Two published catalogue results, one filtered search result; real multipage and genuinely empty unfiltered catalogue NOT RUN. No synthetic data seeded/deleted; retain earlier Storage/queue scope and qualifications.
- **17.02/17.03 and SEC-02..08 — UNCHANGED:** Retain BLUE-F and GREEN-D residual security, provider/session, worker, policy, physical cleanup and operational obligations without waiver.
- **P17-AUD-01..14 — RETAINED:** All 14 historical release gates and 911 historic criteria retained; new observations are not new accredited criteria. No release authorization.
- Evidence integrity: local private artifacts and exact linked manifest/report hashes verified; no runtime re-execution.
  - SILVER1: `phase17-silver1-performance-recon-v10-o0xfgin3/report.txt`; manifest SHA-256 `5c38144028f656276291006aa7773dbbae8ff95d86c4050184f507df3729482f`; report SHA-256 `7db1a40d44935239476cbe1633253f4741f3e4254d0d73b42fdbe12a8d74511d`.
  - SILVER2: `phase17-silver2-performance-baseline-v11-e6tu34nw/report.txt`; manifest SHA-256 `d8dc65e107e1057d46b8bc5eab7f5396e3f01db380f818cfdf25049418be45d4`; report SHA-256 `0e4dea7508660931cc087bc2168072a78a41d5199bf458855a82b4824338727f`.
  - SILVER3: `phase17-silver3-paced-performance-v10-y5og8v21/report.txt`; manifest SHA-256 `4bebbca55845d0bef5a4701e119c876779d3b0b30dcc379e7265db7c171155d6`; report SHA-256 `aaed7ad185f15ce52e5a5fcb34744ec92056b8d6f00b5020d443acae8de499b2`.
- Next action: phase 17.05 scope review, including P17-AUD-05 About canonical, P17-AUD-06 raw dynamic 404/browser profiles, P17-AUD-09 responsive/accessibility/assistive technology. Keep other phase and release obligations visible; fresh scope and authorization for each new action. No gate waiver or production deployment.


## Phase 17.05 — BRONZE-4 SEO/responsive corrections and residual evidence

- Status: BRONZE-1.R1 compiled SEO/raw HTTP baseline (9 PASS, 4 QUALIFIED, 2 REVIEW; 15 GETs/20 observed fetches), BRONZE-2 exact About canonical correction (8 diagnostic and 15 regression GETs; regression 11 PASS/4 QUALIFIED), BRONZE-3 rendered guest profile matrix (13 PASS/1 REVIEW; 14 documents/26 observed fetches). Prior preflight STOPs retained as operator-reported where applicable.
- BRONZE-3.R1: focused four catalogue documents, 2 PASS/2 REVIEW, 20 intercepted fetches and 16 temporary style probes. Width overflow above viewport 43 px at 1280, 7 px at 1366, 0 at 1536 and 390. Candidate selector wrapper narrower than its contents. No source mutation.
- BRONZE-3.R2 V1.0: two exact temporary width:auto !important controls, 10 intercepted fetches; both reduced overflow to zero and recovered original geometry. Both exact inline-style restoration markers false: original STOP/REVIEW remains unchanged; no inferred cause or exact restoration PASS.
- BRONZE-3.R2.R1 V1.1: retained the two geometric observations without redispatch; separately approved one component-local Tailwind important responsive width override, one masked TEST build and four compiled catalogue documents. 4/4 PASS, 20 intercepted fetches, zero diagnostic markers; root client overflow and selector row spill zero at all four widths. Desktop selector 199 px; mobile 268.5 px. Earlier About patch retained; private accepted build backups preserved.
- Exact two source blobs consolidated: `src/app/(public)/about/page.tsx` `d15464bb5c6167442e7a521a39fe40adc8aad781` and `src/components/recipes/recipe-catalogue-order.tsx` `ebb8e1b5b628f6ccd915003443ba33c7ce865a4c`. No global CSS, filter/sort logic, migrations or configuration changes. Browser/client images blocked in reduced harness, sorting not submitted; no production traffic, broader functional/accessibility, SEO indexing or release assurance.

### Explicit residual gate ownership / before-release obligations

- **17.05 — OPEN/PARTIAL:** BRONZE campaign scoped evidence and two exact corrections consolidated; not accessibility, SEO indexing or release certification.
- **P17-AUD-05 — SCOPED CORRECTION VERIFIED; RELEASE REVIEW RETAINED:** About route-specific canonical verified by BRONZE-2 on the earlier compiled build; root semantics and other canonical controls retained. No fresh full-site regression after the catalogue patch, no real crawler indexing.
- **P17-AUD-06 — OPEN/PARTIAL:** HTTP404/noindex preserved. Global raw 404 recovery controls pass; dynamic recipe/category raw H1, recovery link and early theme still qualified in four browser/crawler profiles. Rendered Chromium recovery is sampled, not raw/streaming or crawler equivalence.
- **P17-AUD-09 — OPEN/PARTIAL:** Two desktop overflow controls reproduce, temporary geometry fit and restored; exact inline-style restoration remains unverified. New compiled catalogue fits 1366/1280/1536/390 with exact selector structural contract. Prior basic keyboard/focus/alt observations retained; sort submission, physical-device, contrast, screen-reader/assistive technology, early theme and broader authenticated accessibility not certified.
- **17.02/17.03/17.04 and SEC-02..08 — UNCHANGED:** Retain BLUE-F, GREEN-D and SILVER-4 residual obligations, including direct/auth/UI boundaries, session/provider, physical storage/worker/mail, catalogue positive controls, performance concurrency/cache/capacity and historic cause.
- **P17-AUD-01..14 — RETAINED:** All 14 historical release gates and 911 historic criteria retained; these new observations are not new accredited criteria; no release waiver or production deployment.
- Evidence integrity: retained private artifacts and exact linked manifest/report hashes verified; no runtime re-execution.
  - BRONZE1: `phase17-bronze1-seo-http-baseline-v11-21yuje2t/report.txt`; manifest SHA-256 `4aea7a8970ae53c7e15c95692465eaa7dbd06899ef6445918ee22e34eadf285c`; report SHA-256 `d8aacbe36448b611629aa653e75b678ac5e15b7257ef5549c6d5830ebec09120`.
  - BRONZE2: `phase17-bronze2-canonical-404-v10-jbxbhp57/report.txt`; manifest SHA-256 `8b94be35aece3f3c74b79f3354e37e2a56911faa2130017bc4b9e22c50b1a86e`; report SHA-256 `a35e3847cc592512a6ae9617d56bf122300415c24f479270fb0a414ea21a71ce`.
  - BRONZE3: `phase17-bronze3-browser-accessibility-v10-ubuovcea/report.txt`; manifest SHA-256 `8483551c341378270a1e27b47ac2f896bfbc4c32de6a2044a37c9750375da65d`; report SHA-256 `7a48eeb43c752e29c3ddbe1ccc19f321a4c39967447c2930332d0064b1c003e7`.
  - BRONZE3_R1: `phase17-bronze3-overflow-diagnostic-v10-pb6uh9g3/report.txt`; manifest SHA-256 `95c28c4a42fac8040c567c1f5fa2cac1c3a9ace982fbc504b67dd36f3734798d`; report SHA-256 `f1dca105a38fb5dc9a1c22fe6a4015d15c771d0573eb2a61cae08e77f6576325`.
  - BRONZE3_R2_STOP: `phase17-bronze3-overflow-correction-v10-kzhvyy0m/report.txt`; manifest SHA-256 `a921114b8e453512bfd1a2a38cab65069c827563a4f94a4bbee4a71dd80e75e4`; report SHA-256 `56a4e3339185fc8e769ad38bff360d7e290273531c2cb86681ae39c0fd9439d7`.
  - BRONZE3_R2_R1: `phase17-bronze3-overflow-correction-v11-fro0x2ug/report.txt`; manifest SHA-256 `61f4f5be40ededd7ed3c1808aac840ed32ed08e387f3dbb1eb673f14b27557f5`; report SHA-256 `b42092c28f3182d72b29e999d49faeb29846dd65fc30557894a7a036723c3c1e`.
- Next action: phase 17.06 privacy/legal/consent/retention and abuse-control scope review; keep all prior security, storage, performance, accessibility and release obligations visible. Fresh scoped approval and appropriate review required; no gate waiver.


## Phase 17.06 — VIOLET-4 privacy/abuse evidence and remaining release obligations

- VIOLET-4 private evidence: `phase17-violet4-privacy-consolidation-v10-8_94pf72`.
- Evidence: bronze4 `phase17-bronze4-consolidation-v10-cenav6w6` (manifest SHA256 `30275ebfd72b15ead772bc1a5c39e9841a36b809aba395ae38ea80a26b72a437`), violet1 `phase17-violet1-privacy-recon-v10-_1svs1kh` (manifest SHA256 `66dbfd681777b589a98676ea0d152c08d8915acb8473aaf0dd102068ef74306d`), violet2 `phase17-violet2-privacy-matrix-v10-6xsnmf6b` (manifest SHA256 `fb057cd71a7548b45c563384acca7a6cd15028f8720bd485649a2d071d7cf85b`), violet3 `phase17-violet3-retention-abuse-v10-holqrodl` (manifest SHA256 `914680aab2b2e141b8e0ab766bfa8d98a0e2822be8b2d6d3082f1287ea5a7c0c`), red_r6 `phase17-red31-comment-contract-apply-v12-0qgv3t7d` (manifest SHA256 `9dd08c00917701dc77c220d83cd070d4b8a3d790df556f6e4dc172f12980bcfd`).
- **17.06 — OPEN/PARTIAL:** Scoped VIOLET technical privacy/abuse campaign documented; legal facts, authenticated/hosted storage and actual processing not certified.
- **P17-AUD-10 — OPEN/UNVERIFIED:** Controller/contact and actual processing/providers/transfers/rights/retention/consent decisions and qualified legal review remain required before release. Five legal-notice markers and one privacy marker retained. No factual or consent-source edit without reviewed facts.
- **VIOLET-2 — OBSERVED WITH QUALIFICATIONS:** 10 offline gate mocks and 11/11 scoped guest browser observations; no analytics attempts, disabled local route 404/no-store/empty/no cookie/zero intercepted backend calls. No authenticated persistence, opt-in/out/withdrawal, enabled telemetry or provider proof.
- **VIOLET-3 — REVIEW_REQUIRED RETAINED:** 28/28 offline route/schema cases, 147 isolated handler calls, six fake RPC calls; one read-only aggregate/catalog SELECT. Ten relations RLS enabled and no sampled normal/technical direct privileges; four function contracts matched; food execute predicate REVIEW. Expired quota/reservation and terminal age counts retained as historical observations only. No live quota pressure, scheduled purge, erasure or actual provider delivery.
- **FOOD-RPC — REVIEW RETAINED:** Focused current catalog diagnosis: original named guest/public/auth boundary matches=True; additional effective named roles=service_role; unlisted nonowner direct EXECUTE count=0; historical definition exact=True. No grant change, no actual RPC or JWT behavior certification; VIOLET-3 mismatch retained and separately reviewed before release.
- **17.02/17.03/17.04/17.05 and SEC-02..08 — UNCHANGED:** Retain BLUE-F, GREEN-D, SILVER-4 and BRONZE-4 security, provider/session, worker/mail, cleanup, performance/cache/capacity, responsive/SEO/accessibility and other residual gates without waiver.
- **P17-AUD-01..14 — RETAINED:** All 14 historical release gates and 911 historic criteria retained; new observations are not new accredited criteria. No release authorization.
- VIOLET-4 evidence includes a private unfilled facts checklist; legal content unchanged. Do not copy personal responses or provider secrets into Git. No blanket retention/consent/legal certification.
- Next: phase 17.07 operational scope review (workers/mail, outbox safe retry, provider and recovery evidence); all earlier release blockers retained, no activation or cutover authorized.


## Phase 17.07 — AMBER-5 notification/auth evidence and scoped corrections

- AMBER-5 private evidence: `phase17-amber5-auth-correction-consolidation-v10-auc5rueo`.
- Evidence: amber1 `phase17-amber1-operational-recon-v10-2sj9rseo` (manifest SHA256 `8c02b9ce06bf9a3586c7329f75825af686adb61463c4082b7a6b6d466a73e490`), violet4 `phase17-violet4-privacy-consolidation-v10-8_94pf72` (manifest SHA256 `93da6767be5d75850da0ca4373be6344305ced82e947086ab205bc86322a1cf2`), red_r6 `phase17-red31-comment-contract-apply-v12-0qgv3t7d` (manifest SHA256 `9dd08c00917701dc77c220d83cd070d4b8a3d790df556f6e4dc172f12980bcfd`), amber2 `phase17-amber2-notification-matrix-v10-jt1y8syy` (manifest SHA256 `3dda14689a0bcf645f16ef4408a147f7e32a8d4e59b29f16994f63d60f76ac8a`), amber3 `phase17-amber3-notification-rollback-v10-s08v9zfs` (manifest SHA256 `e4de30026a92149ae57bb43f651522a8d05b0a56c3f12bffca5c4cf7323daf07`), amber4 `phase17-amber4-auth-provider-offline-v10-ykpjgp0_` (manifest SHA256 `909507c20e8ea3376eed67e513e8b77f37ccdfc593b1fe58cf1d015c40b56362`).
- **17.07 — OPEN/PARTIAL:** AMBER operational campaign completed within scope; no global queue processing, scheduler activation, external delivery or production release certification.
- **P17-AUD-11 — OPEN/HISTORICAL:** Historical AMBER-1 12 due pending and three excluded legacy failures retained, not current queue counts. AMBER-2 62/62 isolated source tests and AMBER-3 49/49 exact-ID intentional rollback with independent scoped postflight observed. Global claim, abandoned lease/concurrency, actual worker route, durable retry and provider acceptance/idempotency/delivery remain NOT RUN.
- **SEC-05/06 — OPEN/PARTIAL:** AMBER-4 retained 95 PASS / 2 REVIEW; exact registration UTF-8 maximum and NUL guard now align with recovery, form hint specifies bytes, resend error logs only a fixed marker. AMBER-5 103/103 offline regression and masked build accepted. No actual provider response, registration, recovery, resend, OAuth, browser expiry, global revocation, hosted Auth/SMTP settings or isolated delivery sink certified.
- **SEC-07/08 and P17-AUD-12 — OPEN/UNVERIFIED:** Actual service/worker authorization, global dispatch, hosted operational parity, delivery and backup/restore remain separate; no claim or mail authorized.
- **17.02..17.06 and P17-AUD-10 — UNCHANGED:** Retain all prior security, Storage, performance, SEO/accessibility, privacy/legal/consent/retention and abuse residuals, including earlier REVIEW and NOT RUN dispositions.
- **P17-AUD-01..14 — RETAINED:** All 14 historical release gates and 911 historic criteria retained; new observations are not new accredited criteria; no release waiver or production deployment.
- Exact source corrections: `src/schemas/register-schema.ts` (`e1b25f26103d69cf28212619a10363f848c6bfeb`), `src/app/register/register-form.tsx` (`25fadbe64ffc6ab0043f3af559cd2673c0167aaf`), `src/app/register/check-email/actions.ts` (`8be2b0553b0f42a7f7f4f6c2cfb228378a64cac6`).
- Accepted compiled product hashes retained in private evidence; source regression is not hosted/provider behavior.
- Next: phase 17.08 scope review, hosted parity/recovery readiness and all earlier release blockers retained. No activation or deployment authorized.


## Phase 17.08 — WHITE-4 environment parity and recovery evidence consolidation

- WHITE-4 private evidence: `phase17-white4-parity-recovery-consolidation-v10-m1__bjr2`.
- Linked evidence: amber5 `phase17-amber5-auth-correction-consolidation-v10-auc5rueo` (manifest SHA256 `171a17caf4be4e89748850c45e86c6d42c68653ec492102f50fa7ce648d87516`), amber1 `phase17-amber1-operational-recon-v10-2sj9rseo` (manifest SHA256 `8c02b9ce06bf9a3586c7329f75825af686adb61463c4082b7a6b6d466a73e490`), violet4 `phase17-violet4-privacy-consolidation-v10-8_94pf72` (manifest SHA256 `93da6767be5d75850da0ca4373be6344305ced82e947086ab205bc86322a1cf2`), red_r6 `phase17-red31-comment-contract-apply-v12-0qgv3t7d` (manifest SHA256 `9dd08c00917701dc77c220d83cd070d4b8a3d790df556f6e4dc172f12980bcfd`), amber2 `phase17-amber2-notification-matrix-v10-jt1y8syy` (manifest SHA256 `3dda14689a0bcf645f16ef4408a147f7e32a8d4e59b29f16994f63d60f76ac8a`), amber3 `phase17-amber3-notification-rollback-v10-s08v9zfs` (manifest SHA256 `e4de30026a92149ae57bb43f651522a8d05b0a56c3f12bffca5c4cf7323daf07`), amber4 `phase17-amber4-auth-provider-offline-v10-ykpjgp0_` (manifest SHA256 `909507c20e8ea3376eed67e513e8b77f37ccdfc593b1fe58cf1d015c40b56362`), white1 `phase17-white1-parity-recon-v10-dl_qjg2q` (manifest SHA256 `4aba6b820a217c1ff29b8c466ffbbf9d3b9cbfc3142c9f81dd401fc3f31b3f2a`), white2 `phase17-white2-recovery-readiness-v10-_ipkci4b` (manifest SHA256 `c952143b03f45d56e54d584220209dd4fd519b184498eefd93095c0d428aff87`), white3_v10_stop `phase17-white3-production-parity-v10-ehd_jyp_` (manifest SHA256 `b301b8e690bb04a8b6b98f9f726494dad71514841d6afc7cbe705d9cafe8ab86`), white3_v11_stop `phase17-white3-production-parity-v11-85rw1rgg` (manifest SHA256 `ea8d035d2ec09a5657365626b46660d057fe98a3e6c79f4890ccaa8701aebfb0`), white3_v12_diag `phase17-white3-production-diagnostic-v12-wsz3nhjr` (manifest SHA256 `3607e448b87d056906f1bb43e7f2372da91262ae699fe607266f6e2daa92be13`), white3_v13_failure `phase17-white3-production-parity-v13-b8r5mtbn` (manifest SHA256 `96450a9f3c0a28ab2952faf31a2bfde53c762ed61a7c3245d0f977d6c642b999`).
- **17.08 — OPEN/PARTIAL:** WHITE-1 TEST catalog, WHITE-2 recovery-readiness checklist and WHITE-3.R2 scoped PROD catalog diagnostic observed; full PROD metadata comparison and actual isolated recovery remain incomplete. Documentary campaign only; no release or production activation.
- **P17-AUD-03 — LOCAL TEST ONLY / PROD REVIEW:** WHITE-1 exact 147-version corrected TEST contract, 27 scoped catalog targets and no review candidates; WHITE-3.R2 exact read-only PROD invoker/target banner (operator-attested), two relation contracts with five required columns and effective SELECT checks observed, two named Editorial B2 RPC signatures absent and add_recipe_comment(uuid,text) present. No actual hosted B2 execution or deployment parity. Missing functions require reviewed production migration/rollout plan, not unapproved repair.
- **WHITE-3 full PROD parity — NOT RUN / UNVERIFIED:** V1.0 operator-confirmation STOP before dispatch (0 SQL); V1.1 one parity SQL attempt failed, raw output discarded; V1.2 one distinct catalog-only diagnostic succeeded (zero capability blockers, two missing named B2 functions); V1.3 one guarded parity attempt returned HTTP 400, exit 1, no SQLSTATE or classified cause, no accepted catalog comparison (0 matches, 0 reviews for full matrix). HTTP 400 is not a diagnosis of the root cause. No parity rerun, mutation, migration replay or permission relaxation authorized.
- **P17-AUD-12 — OPEN/UNVERIFIED:** WHITE-2 only found PostgreSQL 14.25 clients, no complete compatible local server suite; synthetic dump/restore NOT RUN, actual hosted backup/restore and representative RPO/RTO NOT RUN. All eight recovery requirements remain open: environment isolation, backup coverage, Auth/config, RPO/RTO, isolated restore, rollback, Storage bytes and private facts. No real backup files exported or restored.
- **SEC-02..08 and prior phase 17.02..17.07 obligations — UNCHANGED:** Retain all prior route/action/RPC, security/Storage/queue/worker, lifecycle/tags/avatar, session/provider, performance/cache/concurrency, SEO/accessibility, privacy/legal/consent/retention and actual notifications/mail blockers. No new accreditation or gate waiver.
- **P17-AUD-01..14 — RETAINED:** All 14 historical release gates and 911 historic criteria retained; new observations are not new accredited criteria. No production authorization or release certification.
- Evidence budget: WHITE-1 one TEST read-only SELECT; WHITE-3 three total PROD read-only attempts (two unsuccessful parity requests, one successful scoped diagnostic); WHITE-2 and WHITE-4 no hosted SQL. Zero business writes authorized. No raw production reference, credentials, application rows, provider values, object paths, backups or raw error output in this documentary section.
- Next: phase 17.09 final regression/release-readiness scope review and 17.10 release decision/controlled cutover only after explicit gate disposition, backup/recovery proof and separate approval. No gate waiver.
