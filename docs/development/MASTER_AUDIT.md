<!-- Initialized: 2026-12-02T02:25:31.562005+00:00
Technical baseline: 5ccddc65d4772f5d7e7b3d27dcc05db13904efb8 -->

# CociHub - Master Audit

## Purpose

Persistent register of project audits, findings and pending actions.

## Historical audit recovery

The complete historical AUD-XXX index has not yet been recovered.
Do not invent identifiers, totals or historical validation results.

This document must be expanded when the original register is available.

## Community audit

| ID | Area | Status |
|---|---|---|
| 01 | Comment integrity | Validated: 22/22 |
| 02 | Private moderation history | Validated |
| 03 | Comment image integrity | Validated: 18/18 |
| 04 | Transactional cleanup queue | Validated |
| 05 | Real Storage integration | Validated |
| 06 | Atomic comment editing | Validated: 11/11 |
| 07 | Atomic comment publication | Validated |
| 08 | PZPUB SQL test register | Validated: 15/15 |
| 09 | Protected image endpoint | Validated |
| 10 | Direct Storage download protection | Validated: 40/40 |
| 11 | Cleanup and reconciliation processor | Validated in TEST; production release pending |
| 12 | Ratings and quotas | TEST technically validated; release browser checks pending |
| 13 | Comment pagination | TEST technically validated; release browser and performance checks pending |
| 14 | Community recipe integrity | Technically validated in TEST: 280 new credited checks |

Summary: 10 validated, 4 TEST-validated with release requirements, 0 pending community audit areas.

All 14 areas have reached validation within their documented scope. This is not production release approval or a claim that every historical AUD-XXX finding has been recovered.

## Historical cleanup findings

Initial findings below are retained for traceability. See subsequent dispositions for their latest documented status.

| ID | Finding | Status |
|---|---|---|
| CLN-07 | Private queue access and permissions | Structurally resolved |
| CLN-08 | Author deletes images before comment | Pending remediation |
| CLN-09 | Admin performs physical cleanup inline | Pending remediation |
| CLN-10 | Failed edit uploads require safe cleanup | Pending remediation |
| CLN-11 | Direct owner/admin deletion policies | Pending remediation |
| CLN-12 | Reconciliation and upload concurrency | Pending remediation |

CLN-08 through CLN-12 are static audit findings.
Real runtime validation remains necessary.

## Historical security work list

This initial list is superseded by subsequent implementation records and remaining release requirements.

- PZPUB register consolidated: 15/15.
- Validate previously issued signed upload URLs.
- Verify technical reader write restrictions.
- Protect active publication and editing uploads.
- Resolve reconciliation race conditions.
- Block direct community image deletion.
- Prevent unsafe path reuse.
- Validate worker isolation and idempotency.

## Maintenance rule

Update existing findings in place.
Do not remove unresolved items or silently mark them as resolved.


## Cleanup processor - Phase B

Validation date: 2026-12-02T03:10:09.541416+00:00

- Secure sequential task claiming validated.
- Expiring lease tokens validated.
- Stale completion tokens rejected.
- Bounded retry scheduling validated.
- Exhausted reservations recovered.
- Completed paths retained.
- Processing RPC execution restricted to postgres.
- SQL acceptance tests: 18/18.
- Post-test integrity indicators: 10/10.

Real concurrent sessions and external Storage operations
remain pending.

CLN-08 through CLN-12 remain open until their respective
remediation and runtime validation are completed.

<!-- PHASE-B-VALIDATED: 2026-12-02T03:10:09.541416+00:00 -->


## Cleanup processor - Phase C.1

Validation date: 2026-12-02T03:43:37.027204+00:00

- Phase B consolidated at c0bd02a.
- Persistent path coordination registry implemented.
- Attached images protected from cleanup admission.
- Active publication reservations protected.
- Retired paths protected against reassociation.
- All four cleanup states tested.
- Existing enqueue trigger remains compatible.
- Acceptance tests: 12/12.

CLN-12 is partially addressed at the SQL level.
It remains open pending edit reservations, signed upload
protection and real concurrency tests.

CLN-08 through CLN-11 remain open.

<!-- PHASE-C1-VALIDATED: 2026-12-02T03:43:37.027204+00:00 -->

## Cleanup processor - Phase C.2

Validation date: 2026-12-02.

- C.1 consolidated at 1ad12f8.
- Persistent edit upload reservations and atomic reservation consumption implemented.
- New edit uploads use authenticated Storage upload with upsert disabled.
- Signed upload operations excluded from the ordinary comment-image policy.
- Partial or uncertain edit uploads no longer trigger direct deletion.
- SQL acceptance tests: 18/18 (CLN-C13 through CLN-C30).
- Manual functional regression: 3/3 (CLN-C31 through CLN-C33), owner-confirmed checklist.
- Post-SQL rollback integrity: 9/9 indicators, before functional fixtures.

CLN-10 is partially addressed: edit upload failures no longer cause direct
Storage deletion; abandoned upload reconciliation remains pending.
CLN-12 is partially addressed: persistent reservations protect edit paths,
but concurrent sessions and late/in-flight uploads remain unverified.
CLN-08, CLN-09 and CLN-11 remain open. No worker activation.
Do not treat the minimum legacy-token quarantine as proof of revocation.

<!-- PHASE-C2-VALIDATED: 2026-12-02 -->

## Cleanup processor - Phase C.3

- Phase C.2 consolidated at b3f28bb.
- Three independent PostgreSQL sessions verified.
- Concurrent claims and foreign token rejection verified.
- Path contention observed using pg_blocking_pids().
- Conflicting operations rejected after real transaction commits.
- Owner-only cleanup authorization RPC installed.
- Completion requires absent Storage metadata.
- Acceptance tests: 18/18 (CLN-C34 through CLN-C51).
- Original contents of seven audited relations preserved.

CLN-12 is partially addressed at the PostgreSQL level.
External Storage races, late uploads and reconciliation remain pending.

CLN-08 through CLN-11 remain open or partially addressed.
Physical cleanup remains disabled.

<!-- PHASE-C3-VALIDATED: 2026-12-02 -->

## Cleanup processor - Phase D

Previous verified commit: 2953831
Migration: 20261202231533_add_comment_cleanup_worker_identity.sql

Implemented:
- Dependency-independent single-task cleanup processor.
- Guarded RPC repository and restricted Storage adapter.
- Dedicated technical client.
- Isolated cocihub_cleanup_worker PostgreSQL role.
- Private cleanup identity registry.
- Extended existing access-token hook.
- Four guarded worker RPC wrappers.
- Database-level processing release constraint.

Validation:
- Processor unit tests: 15/15.
- SQL identity security tests: 8/8.
- Real Auth and RPC denial tests: 3/3.
- Total Phase D: 26/26.
- Accumulated acceptance tests: 244/244.

The technical identity authenticated successfully in TEST.
No unexpected table access or additional executable
security-definer RPCs were detected by the scoped audit.

The four processing RPC wrappers rejected real worker
requests while processing remained disabled.

No physical deletion permission has been granted.
CLN-08 through CLN-12 retain outstanding integrated
Storage and community-service safeguards.

<!-- PHASE-D-VALIDATED: 2026-12-03 -->

## Cleanup processor - Phase E

Previous verified commit: 248d7a9.

Implemented:
- Protected internal comment cleanup endpoint.
- Dedicated Bearer secret configuration.
- Constant-time secret comparison.
- Explicit application cutover lock.
- Exact-path proxy exception.
- Controlled responses without internal identifiers.
- One trusted processor invocation per authorized request.

Validation:
- Endpoint unit tests: 14/14.
- Real HTTP tests: 2/2.
- Notification endpoint regression: 13/13.
- TypeScript and production build passed.
- Total Phase E: 16/16.
- Accumulated acceptance tests: 260/260.

Real HTTP evidence:
- GET returned 405 and method_not_allowed.
- POST returned 404 and disabled.

No database changes or physical deletions.
Worker activation remains forbidden.

Next: Phase F - Orphan reconciliation.

<!-- PHASE-E-VALIDATED: 2026-12-03 -->

## Cleanup processor - Phase F

Previous verified commit: be52508.

Migration:
20261203024613_reconcile_orphan_comment_images.sql

Implemented:
- Bounded metadata reconciliation.
- Dry-run and apply modes.
- Persistent path coordination.
- Protection of attached and actively reserved images.
- Additional one-hour upload and reservation grace.
- Idempotent queue admission.
- Reopening history for completed tasks.
- Manual review of failed or inconsistent tasks.
- Owner-only execution permissions.

Validation:
- SQL acceptance tests: 16/16.
- Real Storage integration tests: 2/2.
- Identical row digests across eight audited relations.
- Total Phase F: 18/18.
- Accumulated acceptance tests: 278/278.

Live inventory after integration:
- Storage objects: 11.
- Attached images: 10.
- Actively reserved objects: 1.
- Original pending cleanup tasks: 5.
- Physical deletions: 0.

A real abandoned publication fixture remains protected.
Its earliest reconciliation eligibility is
2026-12-03T04:28:30.515293Z.

Actual post-expiration admission, late uploads and
physical deletion remain pending integrated validation.

Next: Phase G - Community service integration.

<!-- PHASE-F-VALIDATED: 2026-12-03 -->

## Cleanup processor - Phase G

Previous verified commit: 26658de.

Author and administrator deletion now delegate to
transactional SQL RPCs. Direct application-level image
removal interfaces have been removed.

Moderation, authorization and route revalidation
remain unchanged. Administrative messages distinguish
comment deletion from deferred physical cleanup.

Validation:
- Automated service regression: 10/10.
- Real image-bearing deletions: 2/2.
- Text-only deletion: 1/1.
- TypeScript and build: operator-confirmed passed.
- Total Phase G: 13/13.
- Accumulated acceptance tests: 291/291.

Verified inventory:
- Storage metadata objects: 13.
- Attached images: 10.
- Pending cleanup tasks: 7.
- Both detached test images remain in metadata.

CLN-G13 confirmed identical queue counts (7 before
and 7 after) and successful rollback.

Physical object verification and direct Storage
deletion protection remain pending.

Next: Phase H - Direct deletion protection.

<!-- PHASE-G-VALIDATED: 2026-12-03 -->

## Cleanup processor - Phase H

Previous verified commit: 40312a2.

Migrations:
- 20261203064209_block_direct_comment_image_deletion.sql
- 20261203072916_authorize_comment_cleanup_storage.sql

Implemented:
- Ordinary community image deletion restrictions.
- Independent restrictive DELETE and UPDATE policies.
- Community bucket protection.
- Removal of obsolete permissive deletion policies.
- Dedicated worker SELECT and DELETE privileges.
- Restricted Storage operation policy.
- Session-bound temporary authorization.
- Exact object identity and lease validation.
- Maximum permit duration of 45 seconds.

Validation:
- Phase H.1: 16/16.
- Phase H.2: 12/12.
- SQL and integrity evidence: 20/20.
- API tests: 8/8 operator-confirmed.
- Total Phase H: 28/28.
- Accumulated acceptance tests: 319/319.

Verified inventory:
- Storage metadata objects: 13.
- Attached images: 10.
- Pending cleanup tasks: 7.
- Preserved detached fixtures: 2.
- Missing attached images: 0.
- Issued Storage permits: 0.

Processing remains globally disabled.

Positive Storage authorization, physical deletion,
permit expiration and concurrency require final
integrated validation.

Next: Phase I - Final tests and consolidation.

<!-- PHASE-H-VALIDATED: 2026-12-03 -->

## Phase I - Intermediate checkpoint

Date: 2026-12-03.
Previous verified commit: afa5ce2.

Migration:
20261203074958_add_scoped_comment_cleanup_release.sql

Validated:
- I.1: Real orphan reconciliation, 4/4.
- I.2: Authorization and rollback, 11/11.
- I.3: Scoped release structural checks, 5/5.
- I.4: Real processor integration, 10/10.
- I.5: Concurrency and retry recovery, 7/7.
- I.6: Partial validation, 3/8.

Accumulated acceptance tests: 359/359.
Five planned I.6 tests remain outstanding.

Actual cleanup results:
- Five absent-object tasks completed.
- Three existing objects removed through Storage.
- Independent download verification passed.
- One synthetic concurrency task completed.
- Original eight queue records preserved.

Functional issue:
The comment editor does not support removal of
individual existing photographs.

Implement safe individual removal before completing
I.6 and final automation.

Worker processing remains disabled.
Application endpoint remains locked.
No production activation.

<!-- PHASE-I-CHECKPOINT: 2026-12-03 -->

## Phase I.6.1 - Individual image editing checkpoint

Date: 2026-12-04.
Previous verified commit: 0245785.

Migration:
20261204015147_enable_individual_comment_image_removal.sql

Implemented:
- Individual removal of existing comment photographs.
- Local removal and restoration before saving.
- Atomic editing of text and image references.
- Replacement reservations at the three-image limit.
- Rejection of stale text and image snapshots.
- Transactional queue registration.
- No direct application-side Storage deletion.

Evidence:
- Real individual and sequential complete image removal.
- Real replacement at full capacity: 10/10 checks.
- Automated editor tests: 9/9.
- SQL security and atomicity tests: 10/10.
- Intentional PZ002 rollback confirmed.
- Storage metadata preserved.
- Existing G regression suite: 10/10, not counted again.
- TypeScript validation passed.
- Browser access regression operator-confirmed,
  without individually recorded HTTP responses.

Accumulated registered checks: 388/388.

### Open incident - I.6.3

The final comment deletion audit returned 6/10.

Failed: EDIT-D01, EDIT-D02, EDIT-D03, EDIT-D04.
Passed: EDIT-D05 through EDIT-D10.

The fixture comment remains in PostgreSQL with three
attached images. Its expected deletion was not observed.

The cause has not yet been established.
Do not classify this as database corruption or confirmed
RPC failure without additional evidence.

The entire deletion battery remains pending acceptance.
Its six passing checks are not added to the accumulated total.

### Open frontend incidents

- SSR/client hydration mismatch in comment timestamps:
  server rendered 08:13 while client rendered 09:13.
- Temporary development workaround: TZ=Europe/Madrid.
- Permanent deterministic date formatting remains pending.
- Avatar regression requires explicit final confirmation.

### Release boundary

Worker processing remains disabled.
Application endpoint remains locked.
No production deployment or activation.

<!-- PHASE-I61-CHECKPOINT: 2026-12-04 -->


## Cleanup processor - Final TEST consolidation

Date: 2026-12-04.
Previous verified commit: 4724f4d.

New migrations:
- 20261204072944_automate_scoped_comment_cleanup_claims.sql
- 20261204074728_schedule_comment_image_reconciliation.sql

Accepted checks:
- EDIT-D01 through EDIT-D10: 10/10.
- DATE-R01 through DATE-R04: 4/4.
- AUTO-S01 through AUTO-S10: 10/10.
- SCHED-S01 through SCHED-S08: 8/8.
- REAL-01 through REAL-10: 10/10.

Previous accepted count: 388.
Additional accepted checks: 42.
Accumulated registered checks: 430/430.

The previous I.6.3 failed deletion attempt was superseded
by a successful 10/10 acceptance run. Its original root
cause was not established.

The deterministic timestamp correction was verified
in four runtime timezones and confirmed in the browser.

Automatic scoped claims and session isolation were
validated through real authenticated sessions.

Cron executed the scheduled reconciler successfully.

Seven detached images were removed through Storage API.
An independent reader confirmed their unavailability.
All ten original image SHA-256 hashes were preserved.

### Updated cleanup finding dispositions

- CLN-08: Application deletion integration validated.
- CLN-09: Admin cleanup integration validated.
- CLN-10: Reserved uploads and orphan reconciliation implemented.
- CLN-11: Direct deletion protection validated.
- CLN-12: SQL coordination and worker concurrency validated;
  residual external upload/deletion race review remains open.

Historical pending statements above are retained as
records of their original development checkpoints.
This entry supersedes their current TEST status.

### Final observed TEST inventory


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

### Observed TEST inventory

- Comments: 5.
- Attached photographs: 10.
- Storage objects: 10.
- Pending cleanup tasks: 0.
- Completed cleanup tasks: 16.
- Temporary Storage permits: 0.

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

Recipe attribution is a separate initial-release feature.
The existing 14-area community audit remains unchanged.

Next community audit: 12 - Ratings and quotas.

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

<!-- AUDIT-13-CONSOLIDATION: 2026-12-05 -->

## Audit 14 - Community recipe integrity

Date: 2026-12-08.
Environment: CociHub-TEST only.
Technical checkpoint:
dcf8d4a768a73c5c77300094169d9f71a31d104e

Status: Technically validated and ready for documentary closure.
Documentary closure becomes effective after successful commit,
push and matching local/remote SHA verification.

### Scope

- Community recipe ownership and lifecycle integrity.
- Required publication fields and image metadata protection.
- Ingredient and preparation-step payload validation.
- Versioned image paths and optimistic concurrency.
- Reserved uploads with immutable object paths.
- Community and administrative image editors.
- Moderation restrictions during pending review.
- Transactional cleanup queue and permanent path seals.
- Restricted worker identity and session-bound Storage permits.
- Automatic TypeScript processing and protected HTTP endpoint.
- Scheduled reconciliation and local HTTP scheduling.
- Retirement of direct legacy image mutations.
- Catalog integrity and general regression.

### Fixed closure roadmap

| ID | Area | Status |
|---|---|---|
| 01 | Versioned image architecture | Complete |
| 02 | Mi CociHub image editor | Complete |
| 03 | Physical cleanup and idempotency | Complete |
| 04 | Administrative image editor | Complete |
| 05 | SQL moderation protection | Complete |
| 06 | Restricted worker RPCs | Complete |
| 07 | Automatic TypeScript processor | Complete |
| 08 | Supabase technical connection | Complete |
| 09 | Protected worker endpoint | Complete |
| 10 | Scheduling | Complete |
| 11 | Legacy mutation retirement | Complete |
| 12 | Integrated TEST activation | Complete |
| 13 | Catalog integrity | Complete |
| 14 | General regression | Complete |
| 15 | Documentary consolidation | Effective after verified push |

No additional main tasks were added to the agreed closure roadmap.

### Acceptance accounting

- Previous credited register: 562/562.
- Audit 14 credited checks: 280/280.
- Accumulated credited register: 842/842.
- Final JavaScript regression: 304/304 in 26 files.
- Current SQL regression: 12/12.
- Historical SQL compatibility replay: 3/3.
- General regression relation fingerprints: 29/29.
- TypeScript: PASS.
- Next.js production build performed locally: PASS.
- Static page generation: 33/33.
- ESLint: zero errors and 15 warnings.
- Five visual checks confirmed by the operator.

Repeated regressions receive no additional acceptance credit.
The individual traceability of the early 152 Audit 14 checks
is incomplete. Their historical credited subtotal is retained
without invented identifiers. See TEST_REGISTRY.md.

### Final image acceptance

Checkpoint:
9b88a3ebbb6917ce54c2c2a1c2aa17190fdef2e3

- Real author and administrator sessions validated.
- Direct overwrite, deletion and unreserved uploads rejected.
- Unauthorized new signed upload URLs rejected.
- Legacy external RPC and direct metadata updates rejected.
- Reserved attachment and direct replacement validated.
- Concurrent stale revision rejected.
- Conditional detachment and deferred cleanup validated.
- Four real worker completions verified.
- Independent Storage absence verification: 4/4.
- Fourteen original binary fingerprints preserved.
- Two original profile objects checked through metadata only.
- Scoped final activation fingerprints: 21/21.
- Six completed fixture cleanup records retained.
- Real scheduled Cron execution and HTTP scheduler verified.
- Final Storage inventory restored to 16.
- Installed migrations: 139.

Last observed image controls: t|t|0|0|t|t.

The HTTP scheduler was manually started after acceptance
and returned idle. Continuous local processing depends
on Codespaces, Next.js and the scheduler remaining active.

### Catalog acceptance

CAT-S01 through CAT-S12: 12/12 PASS.

No persistent database, Storage or repository changes
were required for Audit 14.5.

### General regression and correction

Initial regression exposed ten global ESLint errors.
JavaScript, SQL, TypeScript, build and integrity checks passed.

Five React components and five test harnesses were corrected
without disabling lint rules or changing database migrations.

Final JavaScript regression: 304/304.
Final ESLint: zero errors, 15 warnings.

The ten corrected source fingerprints were verified before
and after Git consolidation. Local and remote technical
checkpoint: dcf8d4a768a73c5c77300094169d9f71a31d104e.

### Limits and remaining release safeguards

- Production release and migration execution are not authorized.
- Previously issued signed upload URLs and late/in-flight
  external operations remain release-review concerns.
- A successful stale-revision conflict does not establish
  precise overlap during PostgreSQL lock acquisition.
- The four final fixture grace timestamps were advanced
  by one hour for controlled TEST acceptance.
  The global grace policy was not changed.
- This accelerated test does not demonstrate natural
  expiration of a full one-hour grace period.
- Storage absence was verified through API and metadata,
  not direct inspection of the physical storage backend.
- Automatic main-image cleanup accepts versioned paths only.
  Legacy orphan paths must not be deleted automatically.
- Multi-page scheduled reconciliation above 100 objects,
  external interruption recovery and permanent deployment
  scheduling remain release-review concerns.
- Eight pre-cutover historical SQL suites were not replayed.
  Their original evidence is retained, not represented
  as a new successful execution.
- VUI-01/02/03/09/10 are not individually recovered.
  Do not invent their criteria or award extra credit.
- Earlier Audit 11, 12 and 13 release requirements remain.
- The complete historical AUD-XXX defect register remains
  to be recovered and reconciled.

No new development task is opened by this consolidation.
The next development block begins only after documentary
closure has been confirmed.

<!-- AUDIT-14-CONSOLIDATION: 2026-12-08 -->


## Phase 15 interim consolidation — 2026-12-11

This dated section supersedes earlier current-status and next-action statements, without rewriting historical evidence. Technical baseline: `b6f58c1a8e9f8d117e7e10c85ee2c7ba9bc8e42f` (`feat/recipe-interactions`). Scope fixed at 16 main tasks; 11 consolidated (68.75%), with documented acceptance limitations. TEST only; production deployment not authorized.

| Task | Consolidated findings and disposition |
|---|---|
| 15.01 Historical recovery | 224 commits, 139 migrations, 26 JS and 9 SQL test files inventoried; 16 literal AUD identifiers expanded to 17. Original register not fully recovered. |
| 15.02 Reconciliation | Preserve 842 historical credits; distinguish recovered evidence, gaps and repeat checks. |
| 15.03 Classification | Fixed 16-task scope; no invented historical defects or new main tasks. |
| 15.04 Architecture | 245 source files, 244 TS, 46 client modules, 33 server actions, 15 server-only modules; 365 dependency edges; no direct cycle or invalid client-to-server-only edge detected by static analysis. |
| 15.05 Duplication/legacy | 15 unused candidates, 8 retained for reuse, 7 removed in 15.08; 51 duplicate block pairs not automatically defects. |
| 15.06 TS/ESLint | Initial TS pass, ESLint 0 errors/15 warnings; extended TS 3 unused findings; quality corrections in 15.08. |
| 15.07 Dependencies/configuration | Initial npm audit 17 affected, production 7; remediation in 15.08. |
| 15.08 Confirmed defects | Next and eslint-config-next 16.5.1; dependency audits zero at validation; seven legacy files removed; RHF, autocomplete ARIA, unused symbols and lint corrected; AI logs sanitized. Final extended TS, lint zero warnings, build 33/33. |
| 15.09 PostgreSQL/search | 44 tables, 123 valid ready indexes, 149 functions, 122 policies at baseline; 10 plans reviewed, no proven index bottleneck; retain indexes. Bounded public search RPC and pagination integrated; exact totals, filters, ordering and public-only results. 140 migrations. |
| 15.10 Next performance | Bounded Home, category counts and related recipe RPCs plus request-local category cache. 141 migrations. 21 sequential observations: 105 to 75 TEST requests (-28.57%); home 398.9 to 166.3 ms median, category list 346.3 to 152.3, detail 398.7 to 206.4, recipe detail 758.1 to 694.4. Recipe list and autocomplete did not improve in measured latency. Reader credentials restored after migration; no password reset. |
| 15.11 Images | Three WebP assets, original PNG retained; lazy loading selected cards; shared client preparation for recipe and comment uploads before reservation. Static HTTP Mexican artwork 3037123 to 380382 bytes; optimized mark 1646 to 1182, outline 4592 to 3182. Firefox prototype 39/39; visual 8/8 and functional 13/13 operator-reported. Storage read-only checks PASS, coverage INCOMPLETE (exit 2): one finalized recipe reservation, two consumed comment edit reservations, both baseline public hashes retained, additional third public image. Consolidated with limitations. |

Remaining 15.12 accessibility/responsive; 15.13 visual inventory; 15.14 restricted graphical production asset review; 15.15 regression; 15.16 documentation/handoff. No production access until explicitly authorized within the restricted scope. No concurrent load or large real catalogue acceptance; authenticated/private image delivery, independent user/admin upload attribution, browser waterfall and other browser compatibility remain 15.15 follow-ups. Historical defect register remains incomplete. Earlier release gates retained, including generic dynamic log sites, environment assertions, pg-delta collation warning and Docker catalog-cache warning.

<!-- PHASE-15-INTERIM-CONSOLIDATION: 2026-12-11 -->


## Phase 15.12 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Technical checkpoint: `52052dbf19762c4c86785870b646eac6310c552e`; parent `d325385418bc8c4cb4adf0211ff9913e5292535d`. Scope remains 16 main tasks; 12 consolidated (75%) subject to successful documentary commit and remote verification. TEST only; production not authorized.

15.12 accessibility/responsive foundations: static inventory of 109 TSX files, 668 observations (366 structural, 302 review candidates: 138 reflow, 118 focus, 38 labels, 6 ARIA, 1 pointer/keyboard, 1 autofocus). Observations are not defect counts. Source review distinguished existing dynamic labels/native details behavior from missing accessible names. Operator baseline 6/6 in Firefox, including 320/390/768 px representative views. Five source files corrected: stronger opaque global focus outline, 11 contextual AI field names, 9 label/control associations with useId, comment editor name, three redundant file-input tab stops removed with explicit names, tag search name. No broad responsive redesign. Five source-contract checks added; JS 347/347, extended TS, lint and build PASS. Operator final 12/12. No full WCAG certification: palette contrast (including normal white text on brand orange), screen-reader operation, exhaustive device/browser coverage and effective focus across every route remain limitations for 15.15/design handoff.

Operational incident: nine empty loose Git objects (commit, three trees, five blobs) and five truncated local documents recovered from verified donor/HEAD. Inventory subsequently passed clean-tree and remote baseline guards. Root cause unknown; monitor filesystem/VM if recurrence. No application defect established by this incident.

<!-- PHASE-15-12-CONSOLIDATION: 2026-12-12 -->


## Phase 15.13 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Inventory baseline: `85743d4c359f437ef3de945e75eddee3da5f070c`. 13/16 tasks (81.25%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

Static visual inventory: 109 TSX, 27 page files, one CSS, nine public assets, 4209 static and 137 unexpanded dynamic class groups. Classification PASS: favicon at src/app/favicon.ico; both masks and three optimized WebP references identified. Nine UI primitives: eight with no detected direct TSX importer; FormError imported by FormField. Not proof of dead code. Preserve original graphics and optimized delivery, review contrast and component reuse in design; no redesign or source changes. See VISUAL_INVENTORY.md.

<!-- PHASE-15-13-CONSOLIDATION: 2026-12-12 -->


## Phase 15.14 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Baseline: `dcc75c80b819295a54e8558e0a88d69b203b6f89`. 14/16 tasks (87.5%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

15.14 restricted graphical review: operator explicitly authorized read-only production recipe photo review. Dashboard showed four buckets; only recipe-images was in scope. Operator read-only SQL joined published recipes to existing objects: ten JPEGs, 1,570,293 bytes, legacy main.jpg/main.jpeg paths. All ten downloaded through exact public GET paths and independently hashed/decoded. Local target already valid after a non-overwriting move stopped; two verified staging copies retained. Offline gallery: ten WebP previews, four presentations each; ten screenshots reviewed in conversation. All originals suitable as private design references at preview scale, not a full-resolution quality certification. No TEST import or redistribution; rights unresolved. See CONTINUITY and TEST_REGISTRY for limits and evidence.

<!-- PHASE-15-14-CONSOLIDATION: 2026-12-12 -->


## Phase 15.15 consolidation — 2026-12-13

This section supersedes earlier current-status and next-action statements, preserving historical records. Baseline: `9d819a22d28bcead7ab78a6b113391b5355bc068`. 15/16 tasks (93.75%) upon successful local documentary checkpoint and remote verification. Scope remains fixed at 16; TEST only; no production launch authorization. Official accredited register: **911/911 (842 historical + 69 new identified criteria, counted once by test layer)**, with incomplete individual traceability of part of the historical subtotal explicitly retained. This is a cumulative register, not a single 911-test run.

15.15 regression accepted with documented evidence limitations. A: 347/347 JS in 30 files, zero failed/skipped/cancelled/todo, extended TypeScript, ESLint zero warnings, build PASS, unchanged dependencies. B: 141 exact installed migration versions, TLS verify-full, 27/27 groups (18 NEXT-S and 9 REG-B), read-only rollback; 2 public and 3 exclusively private image paths, SQL role simulation. C: 21/21 public performance observations, 7/7 budgets, 75 TEST requests vs 105 historical baseline (28.57% fewer); 21 image HTTP observations with 12 positive and 9 negative responses, 2 direct anonymous Storage denials separately, real non-admin owner private image 404/200/404 across identities, public RPC parity and local sign-out. V3 exit 2 retained for six missing historical artifacts/comparison limitations; no current functional failure reported. D: REG-D01..08 operator PASS; both user and admin editors confirmed functionally, independent object/reservation attribution not re-audited. E: 69 distinct credits only; see TEST_REGISTRY. No source changes during checkpoint. Proceed to 15.16, not new development.

<!-- PHASE-15-15-CONSOLIDATION: 2026-12-13 -->


## Phase 15.16 final handoff — 2026-12-13

This section supersedes earlier current-status and next-action statements; historical records remain intact. Entry checkpoint: `0750a0ec62a0b172dfd955481cc9ab97a247034c`. Scope: 16/16 (100%) only upon successful local documentary commit and remote verification. No application changes, new tests, migrations, worker activation or production deployment in this documentary task. 911 accumulated criteria (842 historical + 69 distinct), not a single 911-test run.

Phase 15 closed within its fixed scope after verified checkpoint. All 16 tasks accounted for; 15.11, 15.12 and 15.15 qualified limitations retained. Next design proposal/approval and incremental TEST integration, then release gates and explicit launch authorization. See DESIGN_HANDOFF and CONTINUITY. No new main task or release certification.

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

### Accepted Home paths and SHA-256

- `public/cuisine-art/cocina-coreana/cocina-coreana-etiqueta.webp` — `96d045c61f949bc442b5641eaf2aa2fbbc1a9050c1b4dbc9798f0fa832e23cb3`
- `public/cuisine-art/cocina-coreana/cocina-coreana-panoramica.webp` — `0c65a5d47a53b05b87fd32cdc90522b534d330313fc825f9ad19224c12e87e6c`
- `public/cuisine-art/cocina-espanola/cocina-espanola-etiqueta.webp` — `749318d265ee0ea9930c3abb97bd01886855b0c72708bccb831076ba5efed265`
- `public/cuisine-art/cocina-espanola/cocina-espanola-panoramica.webp` — `623b657d0f6ddeba646d3ef2ccacb810e45a6dcbdb2af26fe207777a11a7146b`
- `public/cuisine-art/cocina-francesa/cocina-francesa-etiqueta.webp` — `dc8724be7def39e81c8752159d9e0e38492d7a8a2baa4f8b7a95e6eab9f313fe`
- `public/cuisine-art/cocina-francesa/cocina-francesa-panoramica.webp` — `4dbd56bd7070c02bed0137a462dddc489353dddd9913e87fd60eea07e4702dc9`
- `public/cuisine-art/cocina-griega/cocina-griega-etiqueta.webp` — `d63bc1ef1f555da541af279d0440e4306a53679708c95da9879dd679e9dc4b82`
- `public/cuisine-art/cocina-griega/cocina-griega-panoramica.webp` — `57e1fcb2d8ee7f0f723c1a8f42255f082f5832fd378d2b4562d04221fd74aaa3`
- `public/cuisine-art/cocina-india/cocina-india-etiqueta.webp` — `d62b91a87c125bcfa0864b0f1b28c8b3b1bbbacc765315333516d6d0e5d2946d`
- `public/cuisine-art/cocina-india/cocina-india-panoramica.webp` — `a9a20ccf693b5f02a2f92a23d085a08ebd60bcbc2e0e06095678345e6dc62c11`
- `public/cuisine-art/cocina-italiana/cocina-italiana-etiqueta.webp` — `9e1e781e94ecbe7cd5a5f551ce2b797e60b3a5cc414afb1e3f61a4e3a78d0ad1`
- `public/cuisine-art/cocina-italiana/cocina-italiana-panoramica.webp` — `1e3a7e7ab2a67bcc96fa65da3cb9bb4b36ed5b3925f5ad8123a283dcb9dc800a`
- `public/cuisine-art/cocina-japonesa/cocina-japonesa-etiqueta.webp` — `ea46a9cb44a786ee935c1191af1c064b0ff81f8f4910fd5be24de5608867d3f8`
- `public/cuisine-art/cocina-japonesa/cocina-japonesa-panoramica.webp` — `a51fe205678ca32f03dc67d1163929014c5ba57921b6df21d594e2679c8e13e8`
- `public/cuisine-art/cocina-marroqui/cocina-marroqui-etiqueta.webp` — `d5c34a65a3f8ef5b556548cc90e99f701240406ca94eec5ba91a7e276eb0d614`
- `public/cuisine-art/cocina-marroqui/cocina-marroqui-panoramica.webp` — `f83bf960ae6f64c58a21ec98f11c88ad5b6740578c488c58c4a0efbc59de0dc1`
- `public/cuisine-art/cocina-mexicana/cocina-mexicana-etiqueta.webp` — `98727e0c6e39c4b2eacb2446aac424c0e0c18d7f458329c9b40cbca4ed7a217c`
- `public/cuisine-art/cocina-mexicana/cocina-mexicana-panoramica.webp` — `d8a79021fcd2569bd7b621534fb81c3a4bd1fc241f9a1550af8e45df2d8e46f8`
- `public/cuisine-art/cocina-turca/cocina-turca-etiqueta.webp` — `8816c8ce8e63d0ae68c1caa94a7de2efb1fb802d9c1e4386d1347e197f5726c3`
- `public/cuisine-art/cocina-turca/cocina-turca-panoramica.webp` — `0779e077dcda5fdc0dd75f870a0c58ac5434e331d6736270c92608ff6cc7fb49`
- `src/app/(public)/page.tsx` — `df8bff9cb747cb67b6e503982706ef0435baed6d68e26304812559c4544bee7d`
- `src/app/globals.css` — `9028a58439a72607df212d1628a21be8548da5eda28a2e40ec5d416bb98fe3bc`
- `src/components/layout/home-cuisine-carousel.tsx` — `aa01a1a2f3514a56110e86fa762250715cbe02b50704b70d68f1d960e20fc3f6`
- `src/config/cuisine-art.ts` — `43a18af752a8aa7ca3a8f8682bdc7b2a3b3551740567b81bc1c442f1b0619b83`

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

### Accepted source and protected files SHA-256

- `public/category-heroes/cocina-mexicana.webp` — `35f6daeda8aa0f498c3fd6e030a99370e06f865192d73eedbe1231d273e543f5`
- `public/cuisine-art/cocina-coreana/cocina-coreana-etiqueta.webp` — `96d045c61f949bc442b5641eaf2aa2fbbc1a9050c1b4dbc9798f0fa832e23cb3`
- `public/cuisine-art/cocina-coreana/cocina-coreana-panoramica.webp` — `0c65a5d47a53b05b87fd32cdc90522b534d330313fc825f9ad19224c12e87e6c`
- `public/cuisine-art/cocina-espanola/cocina-espanola-etiqueta.webp` — `749318d265ee0ea9930c3abb97bd01886855b0c72708bccb831076ba5efed265`
- `public/cuisine-art/cocina-espanola/cocina-espanola-panoramica.webp` — `623b657d0f6ddeba646d3ef2ccacb810e45a6dcbdb2af26fe207777a11a7146b`
- `public/cuisine-art/cocina-francesa/cocina-francesa-etiqueta.webp` — `dc8724be7def39e81c8752159d9e0e38492d7a8a2baa4f8b7a95e6eab9f313fe`
- `public/cuisine-art/cocina-francesa/cocina-francesa-panoramica.webp` — `4dbd56bd7070c02bed0137a462dddc489353dddd9913e87fd60eea07e4702dc9`
- `public/cuisine-art/cocina-griega/cocina-griega-etiqueta.webp` — `d63bc1ef1f555da541af279d0440e4306a53679708c95da9879dd679e9dc4b82`
- `public/cuisine-art/cocina-griega/cocina-griega-panoramica.webp` — `57e1fcb2d8ee7f0f723c1a8f42255f082f5832fd378d2b4562d04221fd74aaa3`
- `public/cuisine-art/cocina-india/cocina-india-etiqueta.webp` — `d62b91a87c125bcfa0864b0f1b28c8b3b1bbbacc765315333516d6d0e5d2946d`
- `public/cuisine-art/cocina-india/cocina-india-panoramica.webp` — `a9a20ccf693b5f02a2f92a23d085a08ebd60bcbc2e0e06095678345e6dc62c11`
- `public/cuisine-art/cocina-italiana/cocina-italiana-etiqueta.webp` — `9e1e781e94ecbe7cd5a5f551ce2b797e60b3a5cc414afb1e3f61a4e3a78d0ad1`
- `public/cuisine-art/cocina-italiana/cocina-italiana-panoramica.webp` — `1e3a7e7ab2a67bcc96fa65da3cb9bb4b36ed5b3925f5ad8123a283dcb9dc800a`
- `public/cuisine-art/cocina-japonesa/cocina-japonesa-etiqueta.webp` — `ea46a9cb44a786ee935c1191af1c064b0ff81f8f4910fd5be24de5608867d3f8`
- `public/cuisine-art/cocina-japonesa/cocina-japonesa-panoramica.webp` — `a51fe205678ca32f03dc67d1163929014c5ba57921b6df21d594e2679c8e13e8`
- `public/cuisine-art/cocina-marroqui/cocina-marroqui-etiqueta.webp` — `d5c34a65a3f8ef5b556548cc90e99f701240406ca94eec5ba91a7e276eb0d614`
- `public/cuisine-art/cocina-marroqui/cocina-marroqui-panoramica.webp` — `f83bf960ae6f64c58a21ec98f11c88ad5b6740578c488c58c4a0efbc59de0dc1`
- `public/cuisine-art/cocina-mexicana/cocina-mexicana-etiqueta.webp` — `98727e0c6e39c4b2eacb2446aac424c0e0c18d7f458329c9b40cbca4ed7a217c`
- `public/cuisine-art/cocina-mexicana/cocina-mexicana-panoramica.webp` — `d8a79021fcd2569bd7b621534fb81c3a4bd1fc241f9a1550af8e45df2d8e46f8`
- `public/cuisine-art/cocina-turca/cocina-turca-etiqueta.webp` — `8816c8ce8e63d0ae68c1caa94a7de2efb1fb802d9c1e4386d1347e197f5726c3`
- `public/cuisine-art/cocina-turca/cocina-turca-panoramica.webp` — `0779e077dcda5fdc0dd75f870a0c58ac5434e331d6736270c92608ff6cc7fb49`
- `public/masks/category-hero-curve.svg` — `51e198a71b86d2e9ffbf90d087bd2f13d1cec76d2510afeb5f4053555adbbff7`
- `src/app/(public)/categories/[slug]/page.tsx` — `2c40acb7fcc79bcd0dc51ba1db2ea15cfb64ce10e9d7d4ec9fcbf36fa0e3dbe1`
- `src/app/(public)/categories/page.tsx` — `e0d07bf5bee261fee59f84df582834932b7025261d6f5ca51e23cc949af58e66`
- `src/app/(public)/page.tsx` — `df8bff9cb747cb67b6e503982706ef0435baed6d68e26304812559c4544bee7d`
- `src/app/(public)/recipes/page.tsx` — `1985771c1c4133805871eaa5a9156c1904ffe9d150a8dc2021f744e482fc22b9`
- `src/app/globals.css` — `743523c852fdd3e64efe2c86ad8fe4c5f37fcccb49c11d84197a13206b1152dd`
- `src/components/categories/category-card.tsx` — `acc6068ee1e07ddbdbef48534a902496d90808220a56142fc27d93c8c061d33c`
- `src/components/categories/category-index.tsx` — `12fe7da681b32bfb91daec12baf5ddeb2a771af79e4123f091f475c7312c0f68`
- `src/components/layout/home-cuisine-carousel.tsx` — `aa01a1a2f3514a56110e86fa762250715cbe02b50704b70d68f1d960e20fc3f6`
- `src/components/recipes/recipe-search-autocomplete.tsx` — `3d2dea982b8f889c4a1f16994a3352ee799d987c5170dc5547bfcedf6c079882`
- `src/config/category-presentation.ts` — `35d52e25cb4dd94110b07fa63a97abefec3cfd95980b86ee9a3f46204287a653`
- `src/config/cuisine-art.ts` — `43a18af752a8aa7ca3a8f8682bdc7b2a3b3551740567b81bc1c442f1b0619b83`
- `src/config/recipe-category-hero-images.ts` — `cb237ccaea87f5c4dbed3e4738fbea8b0949cf8e37bf40cf7642ea9cf11e0790`
- `src/config/recipe-category-icons.ts` — `96e8d759a44e187f5ab63ecf6e137b539f868d516e7bc3f2db7eb9f429c69008`
- `src/config/recipe-category-sections.ts` — `1d8dc916b5043d5b5601fb3cbb1d75f2927e63b923b4bda87e8a53b40a660811`
- `src/lib/recipes/category-pagination.ts` — `229c65df57bf331b0a3aeeae26089ab2e48820ee1c2056eb674a3fb9e7030d13`
- `src/services/categories/public-category-service.ts` — `9f5aa02d2489fc518d162763b0c027bbef3c8a2933bec7470712d0d3c7b4c2eb`
- `src/services/recipes/public-recipe-list-service.ts` — `060bd4be24d0556bf05ee0bed8a902655a31ab8d7f33cad3dbf3c0695a316a61`
- `src/types/public-category.ts` — `cfc60cea9a081cf2265e3a6f01c42019d1e900d7b4817469ffa5fbe3b2cc51f7`

<!-- PHASE-16-CATEGORIES-PARTIAL-CHECKPOINT: 2026-12-15 -->


## Phase 16.04.D — Custom category iconography V1.0 (2026-12-15)

Entry checkpoint `a0ca49a309de95ca794faf986acbfd6671acd117`. Artistic acceptance by Sergio and Sandra, followed by user-reported localhost ICO-M01–08 PASS (8/8). Installed 31 approved transparent 128×128 WebP illustrations, rendered at 56×56 in the public category index only; 15 ingredient, 15 preparation and 1 style. Original PNG masters preserved outside this implementation. Eleven cultural flags, existing panoramic headers, Home, category detail and data/pagination contracts preserved. No new query, migration, production deployment or worker activation. Normalized configured category names select explicit static artwork; cultural guard and legacy fallback retained. No activation on other surfaces without separate visual acceptance.

Installation report `phase16-category-icons-v10-Zp7bFa/report.txt`, SHA-256 `1a246382a2d1033545bc7be3a256ad6ea8471e9c342b0a75bf15fa7711f0e5e6` (verified against all 33 accepted written-file hashes). Targeted production-mode TEST build completed; HTTP checks 36/36 (31 exact icon bodies and five pages), 31 index image references at 56×56, 11 cultural links. Public RPC diagnostic messages: build 4, targeted runtime 0; counts are log observations, not root-cause analysis. Previous 38 category manual checks + 8 = 46; accumulated 168 + 8 = 176 satisfactory manual observations. 911 historical distinct criteria unchanged. No extra manual or load-test credit from HTTP checks.

P16-CAT-ART-01 resolved for accepted public-index scope, conditional on successful final commit/push verification. 16.04 planned interventions complete after checkpoint, with outstanding P16-RPC-01 and live multipage validation (>24 real published recipes in a category) retained as release obligations. Five cultural paintings still pending where no artwork exists; approved fallback remains. No release authorization or automatic reconciliation of other main-action counts. Next proposed action 16.05.00 search/catalogue diagnosis, then CH-MET-001 proposal/demo/approval workflow. Do not invent a future SHA; verify HEAD and remote. Terminal 3 remains stopped.

Audit: exact 33 implementation files (2 source + 31 assets) and eight living documents; 41 paths for the final checkpoint. Previous evidence/history remains intact.

## Phase 16.05 — Search and catalogue checkpoint (2026-12-16)

Entry checkpoint `819eed8569a75fabd4326f0718003c1f31ce6199` (branch `feat/recipe-interactions`), CociHub-TEST. 16.05.00 diagnostic; 16.05.B catalogue search; additional Home iconography; 16.05.C filters/order; 16.05.D responsive grid; 16.05.E numbered pagination and recovery; 16.05.F CP-01/02 build and HTTP integration. All planned implementation blocks accepted within available TEST scope; final documentation and normal local commit/push verification (CP-03) are required before the new checkpoint is authoritative. Phase 16 and release remain open.

Sergio reported SRC-M01–10 10/10, FLT-M01–12 12/12, GRD-M01–08 8/8 and final graphical acceptance 5/5 PASS; 35 explicitly numbered manual PASS observations, separate from the preceding 176 observations (211 raw reported observations if accumulated, not distinct criteria). Home illustrated cards separately accepted by screenshot; pagination screenshots and continuation approved, but no separately asserted 10/10 pagination checklist. Historical 911 distinct criteria unchanged; no duplicate credits for HTTP or isolated tests. Final graphical acceptance covers desktop without order-selector horizontal overflow, tablet, mobile, clear/dark states and browser console as operator-reported, not direct automation.

CP-01 production-mode TEST build on Next.js 16.5.1/Turbopack: compiled 16.4 s, TypeScript 17.5 s, static generation completed 33/33; ESLint and TypeScript PASS, exact eight pending source paths unchanged. CP-02 compiled local loopback server: 31/31 HTTP requests (30 expected 200, one expected 400; JSON/no-store contract), two published recipes and two cards; five invalid page inputs returned first-page data; filtered and unfiltered recovery targets followed, query preservation checked; seven order options, Home/categories/sample category/recipe and sitemap responsive to HTTP. No production deployment. P16-RPC-01 stays open: four build messages (three category summaries, one Home selection); zero during targeted runtime. Root cause not established; no full security, load or production certification.

Release gates retained: real catalogue with >24 published recipes; genuinely empty unfiltered catalogue; real category with >24 published recipes (separate gate); P16-RPC-01; historical outstanding release/security/accessibility obligations. No synthetic fixtures, DB mutation, migration, production action, dependency or worker activation. Five outstanding cultural paintings retain the approved fallback; 31 existing static WebPs, flags and panoramas preserved. No unrelated main-phase count reconciliation or release authorization.

Audit accounting: diagnostic 23 HTTP requests; 16.05.D 50 arithmetic grid/count cases; 16.05.E 16 parsing cases, 92 simulated page/window cases plus maximum-offset cap, 23 URL serialization cases (all seven orders); 16.05.F 31 compiled HTTP requests, expected error case included. No second manual credit or release certification. Source/service/route/icon integrity and exact path manifest verified.

## Phase 16.06.00.R — Theme bootstrap and dynamic 404 recovery checkpoint (2026-12-16)

Entry checkpoint `0e6786b76f32370e724afe707a179a847f52dd8a` on `feat/recipe-interactions` (local CociHub-TEST). Both 16.06.00 diagnostic versions stopped on the recipe-specific raw HTTP HTML 404 contract, while two published recipe details rendered their core sections. Operator browser screenshots subsequently showed the custom recipe 404 and exposed the React inline-script warning and nonworking theme control. Preserve the two original failed reports; do not retrospectively mark the raw-HTML contract PASS.

16.06.00.R1: only `src/app/layout.tsx`, `src/lib/theme/theme-bootstrap.ts` and new `src/components/layout/theme-bootstrap.tsx` were changed. ESLint, TypeScript, 20 isolated initial theme cases, remount/storage/system handling and SSR markup checks passed. The root supplies trusted, self-contained early script source to the React bridge; the server emits it for early initialization and a fresh client mount restores the theme through the layout effect without rendering a client-inserted script. The runtime refreshes the current root and avoids duplicate listener sets. No changes to theme selector UI, CSS, route notFound(), recipe data/permissions or artwork.

16.06.00.R2: CP-01 ESLint and build PASS with Next.js 16.5.1 in production mode against TEST; four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime. CP-02 completed ten GET requests (seven HTTP 200, three HTTP 404). Both real published recipe details checked core sections, guest gates, share labels, allergen warning/coverage and related bounds; allergen coverage remained incomplete for both, not a nutritional or safety certification. Six raw HTML responses emitted one early theme script and the emitted implementation passed ten isolated preference/system combinations (reused identical script evidence, not 60 distinct criteria). Home, category index, existing recipe mask and sitemap regression contracts passed.

Sergio confirmed the seven DEV checks THM-R01–THM-R07 and all five final local production-mode TEST checks THM-CP02-M01–M05 (12 operator-reported PASS observations, not 12 new distinct audited criteria). The final five cover Home/selector, published detail/theme, dynamic recipe 404/theme/reload, global 404/recovery and console. These are operator-reported manual checks; GET and isolated JavaScript are not browser hydration, first-paint or independent browser certification.

Two technical observations remain open: P16-RPC-01 (four build diagnostics, zero targeted runtime diagnostics; root cause unresolved); dynamic recipe 404 raw HTML discrepancy (both request profiles returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script; global 404 returned complete custom markup and anchor). Dynamic recipe browser functionality is accepted by the operator, but the original raw-HTML contract is explicitly NOT certified. Keep the distinction in future SEO/SSR review. Existing live multipage, empty catalogue, food data, security/accessibility and other release gates remain open. No fixtures, DB mutation, migration, production deployment, worker activation or unrelated scope changes.

Consolidation is conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next: 16.06.01 recipe-detail editorial design, following proposal/demo/feedback/approval before implementation.

Keep the two original diagnostic failures and evidence; record R1 isolated tests and R2 targeted HTTP/inline results separately from operator manual acceptance. No increment of historical distinct criteria or claim of 60 independent inline cases.

## Phase 16.06.01 — Recipe detail editorial V1.2 checkpoint (2026-12-16)

Entry checkpoint `00835b87909a7e4cd73de9b7c5a04368851a7127` on `feat/recipe-interactions` (local CociHub-TEST). V1.0 editorial recipe detail accepted by Sergio and Sandra after proposal/demo. Four exact implementation paths: public recipe slug page, global CSS (scoped detail rules), recipe ingredients component and new print button. Preserved original data fetching, metadata, 404, allergen warning/coverage, engagement and guest gating contracts; protected services, theme recovery, related cards and approved assets remain unchanged. Hero uses an unmasked recipe photo; original mask asset remains retained. Ingredient checklist is local view state, not persistent favorites; original scaling rules are unchanged. V1.1 widened the editorial desktop container and adjusted margins; V1.2 increased detail typography while preserving earlier CSS as an exact prefix. No Home/catalogue redesign, fabricated recipe data or new dependencies.

Operator-reported DEV acceptance DET-M01–DET-M13: 13/13 on V1.0 (header/photo, times/servings, quantity scaling/reset, ingredient checklist/progress/reset, steps, section navigation, additional info/allergens, community/related cards, sharing/printing, both themes, responsive layout and regression). Subsequent V1.1/V1.2 refinements received aesthetic feedback and final V1.2 visual acceptance. No fresh 13/13 functional run on V1.2 or independent browser regression is asserted. Keep 911 historical distinct criteria unchanged; record these 13 operator observations once without reconciling historical aggregate action/observation counts here.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS, public URL and public-key format/role guard (not full environment attestation), exact accepted paths/hashes before and after the build. Four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime; P16-RPC-01 remains open, root cause not established.

CP-02: 12 completed targeted GET requests (nine expected HTTP 200 and three expected HTTP 404); two real published recipe detail samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions control present in both. Both passed raw HTML editorial structure, anchor/print labels, initial checklist/progress, guest gates, share labels and allergen warning/coverage contracts; coverage incomplete in both (not food safety certification). Two local compiled CSS deliveries and markers verified, not computed style. Six HTML responses emitted an early theme script passing ten isolated preference/system combinations; repeated cases are not distinct criteria. Home, category index, existing mask and sitemap checks passed. Controlled local server stopped.

Dynamic unknown recipe returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 returned HTTP 404 with custom raw H1/recovery and noindex. Browser-like headers are not browser JS/hydration, first paint or visual evidence. Preserve prior operator theme/404 acceptance and the original failures. Real multipage, empty catalogue, food data, accessibility/security, final cross-browser/production-mode interaction regression and other release gates remain open.

Scope consolidation conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next approved main scope 16.07 Mi CociHub: diagnosis and proposal/demo/feedback/approval (CH-MET-001) before implementation. No fixtures, DB mutation, migration, production deployment, worker activation or full release authorization.

Keep 13 operator V1.0 PASS observations separate from V1.2 aesthetic acceptance and targeted HTTP/isolated JS. Preserve earlier evidence; no new distinct historical criteria or unconditional full regression certification.

## Phase 16.07 — Mi CociHub editorial checkpoint (2026-12-17)

Entry checkpoint `5da9ba569639633f3329414e124da6f5de5eb1ee` on `feat/recipe-interactions` (local CociHub-TEST). Consolidate 16.07 design scope after verified documentation and clean local/remote checkpoint; not a full release sign-off. 22 accepted source paths: 18 tracked modifications, four new files; eight living documents appended separately. Preliminary diagnosis 16.07.00: 107 baseline Git blobs, five private guest routes, no live authenticated safety certification. Original application identity, public header/theme, existing auth, queries, actions and moderation contracts retained.

16.07.01 Mis recetas editorial V1.0: genuine own-recipe data, status filters and counts, search/order, card/list views and current-page state; existing published-edit server action with explicit inline confirmation. 16.07.02 Mi perfil V1.0: original welcome card, avatar/data forms and image origin controls retained; six provisional oil illustrations in one approved WebP sprite, original preset identities and gradients retained. R1 verifies exact installed files following duplicate-run STOP. R2 ranks automatic image candidates by validated session identity (per-user fallback if unavailable) and advances through inaccessible images; operator retest of PER-M09 still failed. P16-PER-01 remains OPEN/DEFERRED by operator; no claim of correction. 16.07.03 Mi CociHub V1.1: editorial dashboard, real recent recipes, four status counters and quick links, no modal substitutes; V1.0 test fixture STOP retained, V1.1 corrected test stub without changing proposal bytes. V1.2 shortened desktop fade, mobile gradient and image selection behavior unchanged. 16.07.04 editor V1.0: wider layout, thumbnail, mobile step disclosure, original help content/styles retained apart from responsive placement; approved artwork, theme-aware feedback, real inputs/actions, original save/continue/review gates, no autosave or new database query.

Operator-reported TEST browser acceptance: REC-M01–M10 10/10; PER-M01–M08 and M10–M14 13/14 with PER-M09 FAIL after R2; HUB-M01–M12 12/12 on V1.1 and separate V1.2 fade visual approval (not a fresh 12/12); EDT-M01–M15 15/15, no observations. Total 50/51 distinct operator criteria; one deferred failure. Proposals approved by Sergio and Sandra. Do not modify or reconcile historical aggregate counters here; these are phase-specific observations.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS; public URL/key format and role guard (not full environment attestation), exact accepted paths/hashes before/after. Four targeted public RPC/data diagnostic lines in build, zero in controlled runtime; P16-RPC-01 OPEN, root cause not established.

CP-02: 59 completed targeted GETs: 42 HTTP 200, 14 HTTP 307 (five unauthenticated private routes plus all nine editor-step queries to a placeholder UUID; expected session-required redirect), three expected HTTP 404. Login GET 200, no login submitted. All 31 original category WebPs + one profile preset sprite delivered byte-for-byte. Two published recipe samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions controls both present; editorial/guest/allergen contracts PASS, coverage incomplete (not food safety certification). Two compiled CSS deliveries, six HTML early-theme script checks with ten isolated preference/system cases (not distinct new criteria). Home, category index, catalogue, recipe detail, sitemap and original mask regressions passed. Local controlled server stopped. No real authenticated production browser interaction or RLS isolation verified by these GETs.

P16-RPC-01 follow-up, 2026-12-17: operator reported two public RPC console messages on localhost (Home selection and category summaries) plus the resulting Home error. Inspected shared server-client path and both catch blocks hide the original exception; neither cause nor a fix is inferred. Diagnostic V1.0 run 2T1egW: both public RPCs returned HTTP 200 in isolated DEV and production settings (42 categories, two public recipes, featured/latest 1/1); three guest localhost probes returned ECONNREFUSED, so exit 1, not a failed RPC. After starting DEV server, run jgfZoq: all four isolated anonymous read-only RPC GETs again returned HTTP 200 and all three guest localhost GETs (Home, categories, catalogue) returned HTTP 200 with expected HTML markers and no tested error markers; exit 0. Both used .env.local, TEST URL/public-key guard and DNS succeeded; source blobs, Git status/diff/index/HEAD unchanged, 22 pending paths. This is a bounded diagnostic, not equivalent to actual SSR POST RPCs, authenticated cookies, real browser console or Next prerender/request context. No new authenticated browser decision or final root cause has been reported, so P16-RPC-01 stays OPEN and must be investigated before release. No source or DB changes were made by either diagnostic. Preserve both STOP/PASS reports separately.

Dynamic unknown recipe HTTP 404 with raw marker/noindex, no raw H1/recovery anchor/early theme script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 delivered custom raw heading/recovery and noindex. Browser-like headers are not real browser execution, hydration, first paint or computed styles. Real multipage, RLS/account isolation, authenticated production saves/uploads/review transitions, accessibility/security, and other release gates remain open.

Next approved main scope: 16.08 authentication diagnosis, then CH-MET-001 proposal/demo/operator feedback/approval before changes. No fixtures, DB mutation commands, migration, production deployment, worker activation or authorization for release. No invented checkpoint SHA; record actual local/remote SHA in private checkpoint report after explicit CP-04.

Record 50/51 operator-reported phase-specific observations separately from static/mock tests, V1.2 fade approval and targeted HTTP evidence; do not inflate historical aggregate counts or infer live authorization, production safety or new certification.


## 2026-12-20 — Phase 16.08 authentication consolidation and P16-RPC-01 R1

Entry checkpoint: `dc9cd3f3530251927f55462ebc423b58e948e60c`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. The 16.08 scope is accepted in TEST; consolidation is conditional on the explicit commit and verified local/remote SHA equality and clean tree. No future checkpoint SHA is presumed or production release authorized.

Operator reports: AUT-M01–M12 12/12 editorial acceptance; password recovery 6/6 real TEST criteria; successful registration/email confirmation and received password-change notification; COR-M01–M12 12/12 secure email change; ART-M01–M09 9/9 final artwork acceptance. These are scoped operator reports, not independently rerun browser or security certification. Do not double-count the 39 named criteria into earlier totals; main-action accounting still requires explicit reconciliation.

Technical evidence: initial 16.08 validation STOP (build exit zero but known RPC markers present); R1 later PASS with Node 24, Next 16.5.1, lint/noEmit/build in production mode against TEST with both experimental flags disabled, two isolated anonymous SSR SDK POSTs HTTP 200 with valid shapes, and 20 bounded guest GET contracts. R1 moves client acquisition outside the catch in the two public RPC services only. This avoids swallowing initialization/control-flow exceptions; mocks confirm propagation and existing RPC result/error behavior. No original exception type was captured. P16-RPC-01 remains OPEN (prerender symptom recovered in this bounded build; original authenticated browser incident/root cause not verified). Retain earlier STOP and PASS reports, not just the successful result.

P16-PER-01 remains OPEN/DEFERRED; original raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), authenticated production workflows, actual Google OAuth/complete-profile workflow, RLS/account isolation, accessibility/security, and other release gates remain open. No schema/migration, policy, dependency, worker or production configuration changes are authorized by this consolidation. The TEST-only password recovery and email-change capabilities stay disabled in production mode until a separate reviewed enablement/release step.

TEST provider configuration (operator-managed, outside Git): Resend sending-only TEST key scoped to verified `mail.cocihub.com`, SMTP host `smtp.resend.com`, port 465, user `resend`, sender `notificaciones@mail.cocihub.com`, display name CociHub TEST. The earlier SMTP 550 rejection was due to the unauthorized `cocihub.es` sender domain; corrected sender yielded real delivery. No key/password, user email, raw OTP, recovery URL or session token belongs in Git or evidence intended for sharing. Corporate registration/confirmation, recovery, password-changed notice, and email-change templates use the official public TEST logo (`https://vvceibaxtpljppibrwyk.supabase.co/storage/v1/object/public/email-assets/cocihub-email-logo.png`). TEST recovery allowlist: exact `http://localhost:3000/auth/recovery`; change-email template uses the revised code-based format. Preserve these as TEST configuration, not as production defaults. Password-change notification and Secure email change are enabled in TEST per operator; production settings not changed or certified. Retain private template backups/configuration, use separate credentials per environment, and verify exact production allowlists/templates before any future activation.

Recovery requires explicit DEV TEST flag `COCIHUB_PASSWORD_RECOVERY_TEST_ENABLED=1`; email change requires `COCIHUB_EMAIL_CHANGE_TEST_ENABLED=1`. Recovery uses the separate fixed handoff route `/auth/recovery`, short HttpOnly cookie and fresh nonpersistent client; only validated POST verifies recovery OTP and updates the password. Provider expiry/single-use, identical public request response (minimum floor, not full timing protection), attempted global refresh-token revocation (access JWTs may remain valid until expiry), and explicit revocation failure warning retained. Email change is protected, requires current password and separate confirmation codes for old/new email; no change after only one code, local sign-out after completed change. Operator reports reverse order, invalid/expired/reused codes and profile/recipe/photo preservation PASS. Rate limiting/abuse, logging redaction, session-revocation and production enablement still require separate release review.

R1 scope: `src/services/recipes/public-home-recipe-service.ts` and `src/services/categories/public-category-service.ts`. Preserve existing actual RPC handling and data validation, propagate client creation exceptions instead of catching them as RPC failures. No changes to shared Supabase server client, SQL, public data functions or RLS. Next diagnostic if the original authenticated symptom recurs: capture the real request/prerender exception safely (no cookies, secrets or tokens in shared logs), distinguish client initialization from actual RPC errors, and add targeted authenticated regression evidence. A successful anonymous build does not prove root cause or full incident closure.


## 2026-12-21 — Phase 16.09 administration and native traffic TEST checkpoint

Entry checkpoint: `5e9d5ad47a10b8e1c2bde9c60f2c1f6fbc21dcd1`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. Admin shell, scoped editorial integration and initial native pageview analytics are accepted by the operator in TEST, subject to the explicit documentation + checkpoint verification. No future checkpoint SHA presumed, no production release authorized, no automatic reconciliation of the historical main-action counter.

16.09.00 bounded admin diagnosis: 81 selected Git blobs, seven guest redirects, existing isolated food-catalog query/schema tests; no authenticated authorization proof by diagnostic script. 16.09.02 A shell: operator ADM-M01–M14 PASS (14/14 reported). B1 recipes/categories and B2 ingredient/comment pagination installed with lint/noEmit PASS; additive B2 migration reported applied in TEST, R1 sidebar contrast fixed. Operator approved the editorial appearance and later reported everything perfect; individual B1/B2 real write/role/RLS cases not independently certified. Do not equate scaffold/navigation items with implemented instrumentation.

16.09.03 A: traffic V1.0 static contracts, lint and noEmit PASS; operator verified exact SQL SHA-256 and executed the additive migration in CociHub-TEST. Screenshots show 6 then 18 registered public pageviews, source counts 4+2 then 16+2, observed recipe/category ranks, 7/30/90 ranges and both themes. P16-MET-01 recoverable React hydration error localized to two SVG titles; traffic chart R1 V1.1 uses one interpolated text child in each title, preserving the rest. Six installed React SSR markup cases, lint and noEmit PASS; operator reports browser correction and persistence successful. SQL privilege matrix matches all nine expected cells; transaction-local authenticated non-admin test returned PASS: user rejected by the read RPC; admin browser reads succeeded. Operator reports control of access works. These observations and SQL screenshots are manual evidence, not independent browser/security reruns or cumulative registry credit.

P16-PER-01 remains OPEN/DEFERRED; original P16-RPC-01 authenticated incident/root cause OPEN; raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), actual Google OAuth/profile onboarding and production release gates remain open. No new build, full regression/load, direct REST authorization suite, distributed abuse protection, legal/privacy/consent determination, exhaustive editorial write/RLS or production validation certified by this checkpoint. No production migration/deployment, worker activation or legacy-key deactivation authorized.

DEV TEST only: `COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED=1` for B2, `COCIHUB_TRAFFIC_TEST_ENABLED=1` for capture and admin read. Traffic gate requires NODE_ENV development, exact TEST project URL, loopback origin, modern publishable key format and dedicated server-only `COCIHUB_TRAFFIC_TEST_SECRET_KEY`. Operator enabled new Supabase API key system alongside legacy keys; never store actual keys, session tokens or passwords in Git, logs or shared evidence. New keys were supplied in the terminal via read/export; no .env edit reported by installer. Do not deactivate legacy keys until a separately verified migration.

Additive files: `20261220163000_admin_editorial_pagination_v2.sql` (two versioned read RPCs) and `20261220180000_traffic_analytics_v1.sql` (private daily aggregates + budget, two restricted RPCs). Manual TEST SQL only, no migration execution by scripts; B1 category association precheck not transactional. Traffic records five rendered public routes only; on visible client mount, no raw referrer URL/query, identity, cookie or persistent visitor ID sent; referrer category approximate, DNT/GPC respected. Public collector accepts strictly bounded payload, local same-origin checks, process-local 120/min rate and DB cap 10000 accepted writes/day. This is not a distributed bot/abuse guarantee. Rolling 180-day retention performed on first accepted event of day, not scheduled. Privileged server key only for collector RPC; admin read uses ordinary session with role check. Matrix (read RPC, write RPC, private schema USAGE): anon F/F/F, authenticated T/F/F, service_role F/T/F. Read RPC independently checks auth.uid and is_admin, tested with simulated real non-admin profile and expected 42501 Not authorized. No broad claim about service_role access to other project data or overall RLS/security certification.

Traffic chart R1 exact change: only src/components/admin/admin-traffic-panel.tsx, replace two fragmented SVG title child lists with single strings. No suppressHydrationWarning, data changes or SQL reexecution. Do not store fake fixtures or inferred unique visitor/active counts. Production analytics remains disabled by DEV gate until separate design/security/privacy/operational review and explicit release approval.

### Scoped operator and technical evidence
- ADM-M01–M14: operator reports 14/14 center-of-control shell acceptance, including guest/nonadmin navigation rejection, themes, responsive and no simulated metrics. Not independent rerun.
- B1/B2/R1: isolated contracts + lint/noEmit and exact manifests PASS; operator visually accepts updated modules/sidebar, manual TEST B2 SQL success reported. Individual editing/moderation/authorization/write cases remain separate.
- MET-M01: light/dark visual observations; MET-M02: live capture observed 6 -> 18 pageviews; MET-M03: one recorded daily point represented; multi-day actual series pending; MET-M04: 7/30/90 selection screenshots; MET-M05: unavailable prior period rendered honestly, comparison with populated preceding period not live-certified; MET-M06: source sums consistent (internal/direct only); MET-M07/M08: ranks observed; MET-M09: admin exclusion demonstrated only by unchanged totals in period screenshots, controlled reload no-write confirmation not separately supplied; MET-M10: permission matrix and SQL non-admin read rejection screenshot, operator reports UI permissions work; MET-M11: persistence operator-reported; MET-M12: observed null gaps/no fabricated values. Do not claim 12/12 exhaustive certification.
- P16-MET-01: browser recoverable hydration error in 90-day chart; R1 V1.1 six real installed React SSR title cases PASS, operator reports browser resolution. Closed for observed TEST symptom only.
- Future release tests: populated prior period/multi-day, controlled collector exclusion, REST role and malformed/abuse tests, RLS/real multiuser, retention and load, production-mode build against TEST with experimental flags disabled, responsive/accessibility, privacy/consent and production configuration review. No new historical total credits inferred.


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

### Technical contracts and isolation
Three exact additive migrations: `20261221130000_admin_community_v1.sql` (`public.admin_get_community_v1(integer)`), `20261221143000_admin_service_health_v1.sql` (`public.admin_get_service_health_v1()`), `20261221160000_admin_audit_v1.sql` (`public.admin_get_audit_v1(integer)`). Each restricted read RPC independently checks `auth.uid()`/`public.is_admin()`, security definer with empty search path and qualified references, revoke execution from PUBLIC/anon/authenticated/service_role then grant authenticated only. Existing table grants/RLS unchanged; no privileged service key for these three read paths. `authenticated` EXECUTE is not equivalent to administrator authorization. TEST-only server gates require development, exact TEST project, loopback origin and publishable-key validation. Enable with `COCIHUB_COMMUNITY_TEST_ENABLED=1`, `COCIHUB_SERVICES_TEST_ENABLED=1`, `COCIHUB_AUDIT_TEST_ENABLED=1` alongside existing editorial/traffic flags and their separately supplied credentials. No permanent env changes required. Use only environment variable names in docs, never values of secrets. Scope of audit Service and community metrics remains partial, as described above; do not extend these to production by bypassing gates.

### Test ledger for this increment
| Area | Evidence | Classification |
|---|---|---|
| B–D installed isolated TS/TSX, gate, authorization and data/render contracts; lint/noEmit | Three retained installer reports and logs | PASS — static/isolated |
| B–D SQL application in TEST | Operator reports/screenshots, D exact local psql log | PASS — scoped operator evidence |
| B–D EXECUTE grants and simulated authenticated nonadmin rejection | F/T/F; expected 42501 rejection; D transaction rollback transcript | PASS — scoped SQL, not full real session/RLS |
| B period/theme/community aggregates | Captures and operator report | PASS — scoped visual |
| C manual check, expanded queues/theme and gate toggle | Captures and operator report | PASS — scoped visual/point-in-time |
| D 7/30/90, chronology, both themes, console, independent flag disable/restore | Captures and operator report | PASS — scoped visual |
| D unavailable state | Isolated contracts | PASS — isolated; live fault injection not run |
| Worker runtime, direct mail delivery, full release/security/privacy/load/build | Not exercised here | OPEN; no new cumulative historical test credits |

P16-MET-01 previously corrected observed hydration symptom remains accepted for TEST; current supplied console does not show recurrence. The smooth-scroll and preload warnings are observations to revisit, not newly resolved issues.

### Next scope
After operator reviews the eight documentation appends and explicitly performs the 23-path checkpoint, verify clean Git status, exact parent, local/tracking/remote SHA equality and retained private evidence. The 16.09 administration implementation can then be called consolidated in DEV/TEST for the approved scope. Next: 16.10 informational/legal diagnosis with CH-MET-001 proposal/demo/operator feedback and explicit approval before implementation; then 16.11 responsive/accessibility and 16.12 regression/consolidation. Nine of twelve Phase 16 main blocks approached is scope coverage, not 75% of project completion or release certification. After Phase 16, separate security/performance/operational/production preparation and explicitly authorized deployment; subsequent social features and mobile application outside this closure. Preserve earlier open release conditions and the 3 failed outbox items. No production authorization inferred.


## 2026-12-21 — Phase 16.10: informational and legal design V1.0 acceptance

Entry checkpoint `7d2fc54c50db985f895f96cb984e20c0fcb38875` on `feat/recipe-interactions`. Scoped visual/functional DEV/TEST acceptance of the approved CH-MET-001 proposal/demo and local implementation. Operator supplied the successful 16.10 apply report (UTC 2026-12-21T20:26:14.787951+00:00) and subsequently confirmed “Todo está correcto :D” in chat following the local acceptance checklist. This is general operator acceptance; no individually itemized browser results or post-change screenshots/console were supplied with that confirmation. It is not independent certification. The exact eight implementation paths and original checkpoint are verified by the closure script. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the design scope only, not the substantive legal review or production approval. All existing release gates remain open, including P16-PER-01, original P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

### Implementation contracts and boundaries
Exactly five modified and three new files: four public route pages, shared legal page layout, two scoped CSS modules and `legal-section-index.tsx`. Shared layout renders static semantic navigation/sections; lightweight client index uses scroll/resize/hashchange/ResizeObserver and requestAnimationFrame with cleanup. Section anchors remain native and usable without the active JavaScript indicator. `aria-current` marks the selected document and active section. No global CSS, shared public layout, header/footer, dependencies, environment configuration, migrations, auth changes or analytics activation in this increment. Existing header/footer navigation and legal metadata were intentionally preserved.

Substantive legal open scope: confirm actual operator/controller identity and contact details, real processing purposes, providers and transfers, retention and rights handling, actual cookie/storage/analytics inventory and applicable consent mechanism; review policies against current implementation and applicable requirements before publication. Do not treat the displayed provisional wording as final, fill placeholders with invented values, or activate consent/analytics on the strength of the visual acceptance. Actual HTTP status and canonical HTML/SEO evidence remain separate (including checking inherited public-layout metadata on rendered routes); no canonical change here.

### Test ledger for this increment
| Area | Evidence | Classification |
|---|---|---|
| Pinned Node 24, Next 16.5.1 and three installed Next guide hashes | Operator 16.10 report | PASS — recorded prerequisites |
| Proposed TSX parse and isolated installed React SSR content, metadata and navigation contracts | Retained report and isolated-contracts.log | PASS — static/isolated |
| npm run lint; TypeScript noEmit | Retained report and respective logs | PASS — static |
| Approved visual/functional design on four routes | Operator general confirmation after local checklist | ACCEPTED — operator DEV/TEST, not individually itemized |
| Specific 320/390 px, system theme, focus/accessibility, deep-link/back, last-section, post-change console | Individual artifacts not supplied | No separately verified result; include in broader regression/accessibility review |
| Raw HTTP/canonical HTML, final legal review, production build, full cross-browser/a11y/security/performance/regression | Not certified by this report | OPEN |

The previous Firefox microtask/preload and Next smooth-scroll warnings remain earlier observations; do not claim they are resolved or reproduced by this 16.10 acceptance. No new historical distinct-test credits assigned automatically.

### Next scope
After review of the eight documentation appends and explicit 16-path commit/push, verify clean Git status, exact parent, local/tracking/remote SHA equality and retained private evidence. Next proposed work: **16.11 responsive/accessibility diagnosis**, covering public, authentication, account/editorial and admin flows, viewport breakpoints, keyboard/focus, touch and contrast, then CH-MET-001 proposal/demo and explicit approval for any corrections. Then 16.12 regression and consolidation with all remaining release gates tracked. Ten of twelve Phase 16 main design blocks consolidated for their approved scope after this checkpoint (two remaining); not a measure of whole-project completion or readiness for deployment. Separate release security, performance, privacy/legal/consent, operational/data/migration and production preparation remain prior to any expressly authorized launch. Mobile app and subsequent expanded social features remain outside this closure.


## 2026-12-22 — Phase 16.11: responsive diagnosis and targeted accessibility V1.0 acceptance

Entry checkpoint `a4ed8f654e36aba28022e88785a7e71fbd8283fb` on `feat/recipe-interactions`. Scoped 16.11 DEV/TEST acceptance: representative responsive diagnosis followed by the approved 16.11.06 intervention under CH-MET-001. Operator supplied the successful apply report (UTC 2026-12-22T08:33:55.506138+00:00) and confirmed in chat, “las pruebas que me pediste estan hechas, funcionan bien”. The exact five implementation/test paths, prior 16-path checkpoint and private evidence are verified by the closure script. This is general operator acceptance of the requested manual checks, not independently observed browser/assistive-technology testing. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the scoped responsive/accessibility design work only, not full accessibility, security, legal, performance or production certification. All prior release gates remain open, including P16-PER-01, historical P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

### DEV/TEST configuration incident — distinct from historical P16-RPC-01
Operator supplied 401 RPC diagnostics on Home/category calls, including a private browser session with public routes failing. Independent operator command compared configured local publishable key with Dashboard TEST key without revealing either key: mismatch, local HTTP 401, Dashboard HTTP 200 on the same Home RPC. After operator correction of local .env.local, matching keys and both HTTP 200 were reported; operator confirmed recovery, subsequent route screenshots show restored content. Do not record credentials, infer key revocation or grant/SQL changes, invent private artifacts, or conflate this demonstrated configuration mismatch with the earlier build-time RPC observation. The recovery transcript and subsequent screenshots are operator-supplied chat evidence, not newly executed closure tests. The apply/closure scripts did not edit .env or run DB/auth requests.

### Technical decisions
- `src/components/layout/public-header.tsx`: account summary accessible name includes the visible greeting/display name and menu purpose (native disclosure retained).
- `src/components/admin/admin-shell.tsx`: trigger ref and shared Escape handler for the open mobile trigger/nav; close, prevent default/stop propagation and return focus. Existing navigation, permissions and logout behavior unchanged.
- `src/app/admin/page.tsx` + `src/app/globals.css`: scoped `a.cocihub-admin-new-recipe` rule avoids inherited anchor text color overriding the action palette. Reuse existing approved header-action colors: light #a63f25 / #ffffff (6.25:1), light hover #84331e / #ffffff (8.49:1), dark #f08b6c / #1c1917 (7.17:1), dark hover #ffae94 / #1c1917 (9.77:1). Ratios calculated from declared colors, not measured browser output or complete WCAG conformance. Global focus foundation and all other buttons/layout retained.
- `tests/accessibility-foundations.test.mjs`: retain A11Y-A01–A05; add source-level A06 account name, A07 Escape/focus wiring, A08 scoped action normal/hover text contrast in both themes. Static contract tests supplement, not replace, real keyboard and accessibility testing.
- No dependency, auth, schema, policy, telemetry, environment or deployment changes by installer.

### Test ledger for this increment
| Area | Evidence | Classification |
|---|---|---|
| Node 24, Next 16.5.1; three pinned installed Next guides | Apply report | PASS — prerequisites |
| A11Y-A01–A05 prior baseline | Existing baseline test log | PASS — 5 source tests |
| A11Y-A01–A08 proposed isolated tree and updated repository | isolated-tests.log and accessibility-tests.log | PASS — 8 source tests in each, not 16 distinct tests |
| npm run lint; TypeScript noEmit | Retained report and respective logs | PASS — static |
| Home, menu, footer/account overview, catalogue, detail, editor and admin sampled responsive regions | Operator screenshots in chat | ACCEPTED — representative visual diagnosis only |
| Account disclosure 1024 px keyboard; admin disclosure 390 px Tab/Escape focus; new recipe action in light/dark | Operator general confirmation after requested checklist | ACCEPTED — operator DEV/TEST, no new per-case browser artifacts or assistive technology traces |
| Full scrolling/overflow measurement, 320 footer, compact account in all themes, touch, forms, complete keyboard traversal, screen readers, contrast across other controls, multi-browser/zoom/system-theme and authenticated flows | Not individually verified by this record | OPEN — broader regression/release gate |
| Raw HTTP/canonical HTML, genuine empty/multi-page data, production build and full legal/security/performance/operational regression | Not certified by this report | OPEN |

Earlier Firefox microtask/preload and Next smooth-scroll warnings remain earlier observations; do not claim resolution or reproduction from screenshots. No new historical distinct-test credits assigned automatically.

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

Final R4 accepted status matrix: 99/99 expected statuses; anonymous auth/private/admin redirects and disabled recovery/email-change gates, public/API error cases and selected byte equality verified. Actual normal-user/admin read/navigation and B2 visuals reported by operator, not exhaustive access control. Final R4 diagnostic markers all zero; original R1 repair isolated baseline reproduced. Do not reclassify the prior /about or raw 404 observations as closed or infer a production migration/authorization from this audit.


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

### Release gate ledger (proposed priorities retained; no gate certified here)

| ID | Priority / phase | Current disposition | Scope and next acceptance |
|---|---|---|---|
| P17-AUD-01 | P0 / 17.02 | OPEN / UNVERIFIED | Auth/session/OAuth/onboarding/recovery; role/RLS and controlled writes. Approved TEST account/role matrix, negative/positive authorization and write/RLS evidence; no unapproved mail or writes. |
| P17-AUD-02 | P0 / 17.02/17.03 | OPEN / PARTIAL — sampled public delivery PASS | Protected image/storage access, cross-user access. Positive authorized delivery and unauthorized rejection with restricted TEST fixtures; no privileged-key exposure. |
| P17-AUD-03 | P0 / 17.02/17.08 | LOCAL TEST ONLY | Editorial B2 production activation and SQL parity. Explicit production activation decision; verify migration/roles/limits independently; no local-test bypass in hosted app. |
| P17-AUD-04 | P1 / 17.01/17.04 | OPEN — scoped non-recurrence; historical cause unknown | P16-RPC-01 historical RPC/build root cause. Review historical evidence and distinguish authentication/config from root cause; controlled scoped repro or documented residual uncertainty. |
| P17-AUD-05 | P1 / 17.05 | OPEN | About canonical. Route-specific canonical in raw HTTP; root and other canonical routes unchanged; build/HTTP regression. |
| P17-AUD-06 | P1 / 17.05 | OPEN (4 profiles) | Dynamic recipe/category raw 404 browser/crawler. HTTP 404 and noindex preserved; separately verify raw H1/recovery links/early theme and rendered browser; no equivalence claim. |
| P17-AUD-07 | P1 / 17.03 | OPEN / PARTIAL | Real catalogue/category multipage and genuinely empty unfiltered catalogue. Approved isolated fixtures exceeding 24 published records, exact pagination and empty catalogue; no unsolicited TEST data mutations. |
| P17-AUD-08 | P1 / 17.04 | OPEN / UNVERIFIED | Runtime performance/load and actual cache behavior. Agreed representative data, measured request/render/cache behavior and bounded load budget; no production traffic. |
| P17-AUD-09 | P1 / 17.05 | OPEN / PARTIAL | Responsive/accessibility and assistive technology. Keyboard, focus, contrast and screen-reader matrix at agreed devices; preserve approved UI. |
| P17-AUD-10 | P0 / 17.06 | OPEN / UNVERIFIED | Privacy/legal/consent/retention, cookie/storage/analytics inventory and abuse controls. Verified actual operator/processors/rights/consent/retention and appropriate independent review; actionable abuse-control tests. |
| P17-AUD-11 | P0 / 17.07 | OPEN / HISTORICAL | Outbox 3 failed and 10 pending in older snapshot, workers/mail. Current read-only evidence after approval, safe retry/idempotency and operational checks before any activation; historical counts are not current. |
| P17-AUD-12 | P0 / 17.07/17.08 | OPEN / UNVERIFIED | Backup/restore, production config/buckets/key cutover and migrations. Rollback/recovery proof, reviewed least-privilege environment separation and explicit cutover plan; no production changes now. |
| P17-AUD-13 | P2 / 17.01 | OPEN / DEFERRED | P16-PER-01 profile automatic background M09. Explicit scope/acceptance decision; separate approved visual validation if implemented. |
| P17-AUD-14 | P0 / 17.09/17.10 | NOT STARTED | Release regression, publication authorization. All relevant release gates evidenced or explicitly dispositioned with risk review; final operator approval and controlled deploy/rollback plan. |

### Proposed 17.02 validation matrix (planning only, all NOT RUN)

| Proposed check | Actors / boundary | Required evidence before acceptance |
|---|---|---|
| SEC-01 | Guest, existing normal account, existing admin, restricted image reader | Read-only inventory of auth, session, claims, role checks and SQL policies; permission requirements independently reviewed. |
| SEC-02 | Guest vs normal vs admin | Route, API, server-action and RPC authorization matrix; separately approved bounded positive/negative requests. Redirect alone is not object authorization. |
| SEC-03 | Distinct approved TEST users A/B | Own vs another user's records, public vs draft/private recipes/comments/favorites/profile; test fixture provenance, explicit controlled writes and cleanup if needed. No guessed production object paths. |
| SEC-04 | Guest, owners A/B, admin and technical reader | Public, authorized private, denied cross-user, invalid/missing recipe and comment image cases; status, empty denied body, MIME/framing/cache/headers and visual decode where appropriate. No bucket or policy weakening. |
| SEC-05 | Session lifecycle, ordinary account/admin | Login/logout, refresh, expiration, revoked sessions and privilege boundaries. Existing TEST accounts; no secrets or cookies in evidence. |
| SEC-06 | Onboarding, confirmation, recovery, email changes and Google OAuth | Review gates, redirect allowlists and expected outcomes first; separately authorized TEST provider/mail flows only. |
| SEC-07 | Admin/B2 and normal account | Role checks at UI, service, RPC and SQL boundaries; local B2 gate is not proof of production enablement, DB parity or authorization. |
| SEC-08 | Read/write RLS and storage policies | Review migration/test inventory and denied as well as allowed cases with nonprivileged actors; explicit TEST SQL/write approval, no service-role shortcut, no production requests. |

These identifiers are proposed planning labels, not new accredited criteria, security findings, or authorization to perform the tests. Collect sanitized actual evidence and disposition failures before each next step. Any state mutation must have independently approved TEST target, bounded fixture scope and recovery/cleanup. Release gates cannot be inferred from this baseline.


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

### Gate dispositions

SEC-01 inventory; SEC-02 partial anonymous static GET (18 distinct criteria each OFF/ON); SEC-03 NOT RUN; SEC-04 OPEN/PARTIAL historical two-object public delivery; SEC-05/06 OPEN; SEC-07 OPEN/PARTIAL guest route gating + local visual acceptance; SEC-08 NOT RUN. P17-AUD-01 OPEN/PARTIAL route evidence; P17-AUD-02 OPEN/PARTIAL sampled public images; P17-AUD-03 OPEN/LOCAL TEST ONLY (P0); P17-AUD-09 OPEN/PARTIAL import contrast. All remaining gate dispositions retained, including P17-AUD-14 NOT STARTED. No release approval.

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
