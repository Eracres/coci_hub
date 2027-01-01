<!-- Initialized: 2026-12-02T02:25:31.562005+00:00
Technical baseline: 5ccddc65d4772f5d7e7b3d27dcc05db13904efb8 -->

# CociHub - Technical Decisions

## TD-001 - Persistent cleanup queue

Status: Implemented and validated.

Reuse cocihub_private.comment_image_cleanup_queue.

Preserve completed and failed paths to prevent unsafe reuse.

States:
pending, processing, completed, failed.

## TD-002 - Dedicated cleanup identity

Status: Proposed.

Proposed role: cocihub_cleanup_worker.

Do not reuse the image reader or automatically grant service_role access.

Worker permissions must be explicitly tested before activation.

## TD-003 - Physical Storage deletion

Status: Accepted design, pending implementation.

Delete binary objects through the Storage API.
Never substitute deletion of storage.objects metadata.

## TD-004 - Upload and cleanup concurrency

Status: Pending implementation.

A simple age check or processing lease does not prevent all races.

Protect publication reservations, edit uploads, existing references,
signed upload URLs and previously queued paths.

## TD-005 - Retry policy

Status: Implemented and SQL validated in phase B.

- One task per claim.
- Lease duration: 5 minutes.
- Maximum attempts: 5.
- Retry delays: 1, 5, 15 and 60 minutes.
- Exhausted tasks require review.
- Stale tokens cannot complete or fail a newer reservation.

## TD-006 - Test isolation

Status: Accepted.

Use rollback-protected SQL test fixtures.
Check exact SQLSTATE and constraint names.
Use real SDK sessions for authorization and external Storage tests.

## TD-007 - Documentation continuity

Status: Approved.

Maintain persistent documentation under docs/development.

Record significant results, decisions, incidents and pending actions.
Update documentation at phase consolidation.

Avoid duplicating complete chat transcripts.

## TD-008 - Development workflow

Status: Approved.

Group compatible changes and checks.
Do not bypass critical verification gates.
Use versioned migrations for persistent database changes.
Validate TEST project identity before applying migrations.
Use targeted Git staging and verify the remote commit.


## TD-009 - Cleanup processing RPC security

Status: Implemented and SQL validated.

The three processing functions are SECURITY DEFINER,
owned by postgres, with an empty search_path.

Execution is restricted from anon, authenticated,
service_role and cocihub_image_reader.

A dedicated worker identity must be authorized separately.

## TD-010 - Lease recovery and token fencing

Status: Implemented; sequential SQL validated.

Use FOR UPDATE SKIP LOCKED to reserve tasks.
Generate a new UUID token for every claim.
Require a current unexpired token for completion and failure.

Expired reservations can be reclaimed within attempt limits.
Exhausted tasks transition to failed.

Independent concurrent sessions remain to be tested.

Lease fencing does not by itself protect external Storage
operations from overlapping requests or late uploads.

Phase C protections remain mandatory before worker activation.

<!-- PHASE-B-VALIDATED: 2026-12-02T03:10:09.541416+00:00 -->


## TD-011 - Persistent image path coordination

Status: Implemented and sequentially SQL validated.

Use a private table with one primary key per image path.

Acquire transactional row locks through an UPSERT,
using deterministic ordering for multiple paths.

Reference and reservation triggers coordinate with
cleanup queue admission.

All cleanup states prevent path reassociation.

Persistent path guards and cleanup tombstones must
not be removed without a separately validated policy.

Tradeoffs:

- Additional database writes.
- Persistent registry growth.
- Potential multi-transaction lock contention.

Real concurrency and deadlock behavior remain unverified.

Transactional locks do not extend across external HTTP calls.
Editing uploads and late signed uploads require Phase C.2.
Worker authorization and concurrency require Phase C.3.

<!-- PHASE-C1-VALIDATED: 2026-12-02T03:43:37.027204+00:00 -->

## TD-012 - Reserved authenticated edit uploads

Status: Implemented, sequential SQL and manual functional regression validated.

Replace signed edit uploads with authenticated non-upsert uploads using
server-generated paths reserved in PostgreSQL. Reuse path guards; consume
new edit reservations in the attachment transaction. Retain consumed and
expired reservation evidence; abandoned reservations require reconciliation.

20-minute reservation lifetime; 9 active reservations per comment; 3
attached images maximum. No direct removal on partial edit upload failure.

## TD-013 - Legacy signed upload transition

Status: Policy and minimum deadline installed; external behavior pending.

Cutover: 2026-12-02T06:48:03.792593Z.
Minimum legacy quarantine: 2026-12-02T08:48:03.792593Z.

Exclude signing, signed upload and upload-update operations for ordinary
roles in the comment-image bucket. Do not equate elapsed time or a policy
inspection with proof of token revocation or absence of in-flight uploads.
Keep cleanup disabled until concurrency, late uploads, worker authorization,
reconciliation and service/deletion safeguards are validated.

<!-- PHASE-C2-VALIDATED: 2026-12-02 -->

## TD-014 - Cleanup authorization and completion

Status: Implemented and SQL validated.

Authorize processing using the persistent path guard,
current lease token, expiration, reference checks,
active reservation checks and legacy quarantine deadline.

Completion requires absent Storage metadata.

All processing functions remain restricted.
A database authorization does not retain locks across HTTP.
External deletion and late uploads require integrated safeguards.

## TD-015 - Independent concurrency tests

Status: Validated.

Use three independent PostgreSQL sessions.
Observe real blockers through pg_blocking_pids().
Test both rollback and committed conflict scenarios.

Remove only synthetic fixtures generated by the test.
Compare complete row digests before and after.

## TD-016 - Codespaces database connection

Status: Verified in CociHub-TEST.

Use the existing GitHub Codespace when changing computers.

Session pooler:
- Host: aws-1-eu-west-1.pooler.supabase.com
- Port: 5432
- Database: postgres
- User: postgres.<linked TEST project reference>
- SSL mode: verify-full

Certificate location:
 /workspaces/cocihub-certificates/cocihub-test-ca.crt

Keep certificates outside the repository.
The database password must be entered interactively.
Never store passwords or access tokens in living documentation.

The /workspaces directory persists across ordinary container rebuilds.
A new or deleted Codespace requires environment preparation.

Certificate verification:
    openssl x509 -in /workspaces/cocihub-certificates/cocihub-test-ca.crt -noout -subject -dates

Bash and Python concurrency scripts run in Codespaces Terminal 2,
not in the Supabase SQL Editor.

<!-- PHASE-C3-VALIDATED: 2026-12-02 -->

## TD-017 - Isolated cleanup processor

Status: Implemented and unit tested.

Separate the processor from RPC and Storage infrastructure.
Process exactly one reserved task per invocation.

Validate canonical image paths, task identity, lease token,
attempt count and lease expiration before deletion.

Require a 60-second lease margin before external deletion.

Do not treat an empty Storage response as physical
deletion evidence. Require SQL completion checks.

Preserve uncertain completion state rather than
overwriting a potentially committed outcome.

## TD-018 - Dedicated cleanup identity

Status: SQL and real authentication validated.

Use cocihub_cleanup_worker instead of service_role
or cocihub_image_reader.

Retain the existing access-token hook and reader behavior.
Only registered, enabled technical identities may receive
the cleanup worker role claim.

Keep credentials server-side and outside source control.
Do not document actual credentials or environment-specific
identity identifiers in tracked files.

## TD-019 - Database processing release lock

Status: Installed and validated in TEST.

Keep original processing RPCs restricted to postgres.

Expose guarded worker RPC wrappers which verify the
technical identity and processing authorization.

The cleanup_processing_not_released constraint prevents
processing_enabled from being set to true.

A separate reviewed migration is required before release.

No Storage deletion privileges are granted in Phase D.

<!-- PHASE-D-VALIDATED: 2026-12-03 -->

## TD-020 - Protected cleanup endpoint

Status: Implemented and validated.

Use POST /api/internal/comment-cleanup/process.

Use an independent 256-bit hexadecimal Bearer secret:
COCIHUB_COMMENT_CLEANUP_SECRET.

Validate configuration and authorization before
initializing technical clients.

Use constant-time comparison for valid-format secrets.
Never accept caller-controlled image paths, lease tokens
or processing limits.

Return controlled status-only responses with no-store
cache protection.

Bypass session middleware only for the exact internal
endpoint path. Preserve the notification endpoint.

Keep the application cutover constant false until
all integrated security requirements pass.

## TD-021 - Worker release safeguards

Status: Processing remains locked.

Release requires:
- Explicit application cutover.
- Explicit environment activation.
- Reviewed database processing release.
- Restricted Storage permissions.
- Late upload reconciliation.
- Direct deletion protection.
- Integrated security and regression validation.

No scheduler or automatic processing is enabled.

<!-- PHASE-E-VALIDATED: 2026-12-03 -->

## TD-022 - Bounded orphan reconciliation

Status: Implemented and validated within Phase F scope.

Use owner-only reconciliation of metadata from the
recipe-comment-images bucket.

Default batch size: 50.
Maximum batch size: 100.

Use UUID keyset pagination and restart from a null
cursor for every complete inventory cycle.

Protect attached images and active reservations.
Require an additional one-hour grace period.
Respect legacy signed-upload quarantine.

Use persistent path guards and revalidate candidates
before queue admission.

Dry-run must perform no writes.
Reconciliation must never delete Storage objects.

Archive completed task state before reopening a
retired path whose object has reappeared.

Preserve terminal failures for manual review.
Do not enable automatic execution yet.

## TD-023 - Real orphan integration fixture

Status: Initial integration tests passed.

A normal authenticated TEST user reserved two paths
and uploaded one synthetic PNG without finalizing
the publication.

Preserve the object and the unused reserved path.

Fixture identifiers are stored outside Git:
 /workspaces/cocihub-audits/phase-f-fixture.json

Earliest reconciliation eligibility:
2026-12-03T04:28:30.515293Z.

Final integration must verify expired upload rejection,
actual queue admission and idempotency.

Do not alter Storage timestamps or shorten the grace
period to accelerate testing.

Do not confuse ordinary TEST accounts with technical
cleanup or image reader identities.

<!-- PHASE-F-VALIDATED: 2026-12-03 -->

## TD-024 - Transactional community deletion

Status: Implemented and validated.

Use existing authorized SQL RPCs for comment deletion.

Register detached paths through transactional triggers.
Do not delete comment image objects from application
services or browser components.

Reconcile abandoned uploads after applicable
reservation expiration and grace periods.

Preserve moderation and route revalidation.

Distinguish immediate comment deletion from deferred
physical image cleanup in administrative messages.

Remove direct Storage deletion privileges in Phase H.
Keep the cleanup worker locked.

<!-- PHASE-G-VALIDATED: 2026-12-03 -->

## TD-025 - Direct Storage deletion protection

Status: Implemented and validated within Phase H scope.

Ordinary users and application administrators must not
delete or overwrite community image objects directly.

Keep restrictive RLS policies scoped to the
recipe-comment-images bucket.

Remove obsolete permissive community deletion policies.

Preserve unrelated recipe images and profile buckets.

Use transactional comment operations to register
cleanup tasks instead of direct physical deletion.

These restrictions apply to roles subject to RLS,
not privileged roles that bypass RLS.

## TD-026 - Session-bound worker Storage authorization

Status: Implemented; positive integration pending.

Use the dedicated cleanup identity, never service_role.

Grant only required Storage schema usage and object
SELECT and DELETE privileges.

Require a temporary authorization bound to:
- Registered technical identity.
- Authenticated session identifier.
- Exact canonical object path.
- Current task lease token.
- Storage object identifier and update timestamp.
- Matching object ownership.

Maximum permit duration: 45 seconds.
Only one outstanding permit at a time.

Require active processing and absence of protected
references and reservations.

Allow only the intended Storage deletion operation.

Keep the application and database cutover locked
until final integrated verification.

Do not assume that SQL authorization and an external
Storage HTTP request form one atomic transaction.

<!-- PHASE-H-VALIDATED: 2026-12-03 -->

## TD-027 - Scoped integration release

Status: Implemented and validated in TEST.

Replace the absolute database processing constraint
with an explicitly scoped release window.

Maximum release duration: five minutes.
One authorized path per release.
Retain the independent 45-second Storage permit.

Validate claim, authorization, completion and failure
against the release scope.

The application endpoint remains locked.
Close all release windows after integration tests.

Expiration prevents new authorization but does not
guarantee cancellation of an existing HTTP operation.

Final automated release design remains pending.

## TD-028 - Individual community image removal

Status: Implemented and validated in TEST.

Allow removal of individual existing comment images
during editing.

Changes must remain local until confirmed by saving.
Preserve existing ownership, reference and reservation
validation.

Use transactional queue registration for removed paths.
Never perform direct client-side physical deletion.

Preserve remaining images and support cancellation.

Validate the complete editing workflow before final
community cleanup automation.

<!-- PHASE-I-CHECKPOINT: 2026-12-03 -->

## TD-028 - Implementation follow-up

Individual removal is implemented through local editor
state, original body and image snapshots, replacement
reservations and an atomic PostgreSQL update.

Existing RPC contracts remain available.

Reservation duration: 20 minutes.
Maximum active reservations per comment: 9.
Maximum attached photographs: 3.

Removed image references enter the existing cleanup queue.
Physical deletion is not performed by the editor.

Snapshot comparison detects differing original text
or image paths. It is not complete version-based fencing.

Existing updated_at semantics are preserved.
Image-only edits do not necessarily update the edit timestamp.

## TD-029 - Frontend source delivery methodology

Status: Approved by project owner on 2026-12-04.

Mandatory for frontend work:

1. Provide the exact path and code command.
2. Provide the entire updated source file.
3. Apply this rule even for a single changed line.
4. Deliver copyable source code directly in chat.
5. Replace the complete file through Visual Studio Code.
6. Validate the resulting source before consolidation.
7. Do not use Python or shell search-and-replace scripts
   for frontend source modifications.

Clarification approved by the owner on 2026-12-05:
8. Deliver complete frontend source directly in chat.
9. Do not substitute downloadable TXT files or temporary
   source copies for inline frontend code.
10. For new frontend files, provide the creation and
    opening command together with the complete source.

This clarification supersedes temporary frontend
source delivery provisions in TD-037.
Temporary files remain appropriate for validation reports.


For coordinated frontend changes, provide complete
application files for their dependent service and action
modules when these are delivered for direct replacement.

This methodology does not replace the established
automated backend, database and infrastructure workflow.

Continue using:
- Prior technical analysis.
- SQL inspection and acceptance queries.
- Versioned database migrations in Codespaces.
- TEST identity verification and dry runs.
- Automated implementation and validation scripts.
- Targeted Git staging.
- Verified remote checkpoints.
- The five living development documents.

Group compatible actions and avoid unnecessary
repetition without weakening security checks.

## TD-030 - Deterministic comment timestamp rendering

Status: Implemented and validated in TEST.

Observed SSR/client hydration mismatch due to implicit
runtime timezone differences in Intl.DateTimeFormat.

Development workaround:
TZ=Europe/Madrid npm run dev

This workaround is not the final production solution.

Choose and validate an explicit deterministic date
formatting policy. Preserve the frontend source delivery
rules in TD-029.

<!-- PHASE-I61-CHECKPOINT: 2026-12-04 -->


## TD-030 - Implementation follow-up

Use an explicit Europe/Madrid timezone in Intl.DateTimeFormat.
The runtime timezone no longer determines comment timestamps.

Four timezone regression checks and browser hydration passed.
Future internationalization may introduce user timezone preferences.

## TD-031 - Automatic session-bound processing release

Status: Implemented and validated in TEST.

Retain the manually scoped processing mode.
Automatic mode is independently owner-controlled.

Serialize claims through the worker identity singleton.
Bind each automatic release to one path and Auth session.
Retain existing five-minute leases and 45-second Storage permits.

Close successful releases transactionally.
After failure, retain the release window until expiry
to reduce the risk of overlapping uncertain requests.

Reuse the existing retry and exhausted-task mechanisms.
Do not grant unrestricted deletion permissions.

Both processing switches remain disabled after TEST.

## TD-032 - Bounded scheduled reconciliation

Status: Implemented and validated in TEST.

Use pg_cron for owner-only database reconciliation.
Use a persistent UUID cursor, one page of up to 100 objects,
and transactional cursor advancement.

Default schedule: hourly.
Register both the runner and Cron job as disabled.

Keep the application HTTP scheduler separate.
Do not store HTTP authentication credentials in Cron commands.
Permanent application scheduling remains deployment work.

Real scheduled execution was verified against 17 objects.
Multi-page scheduled execution requires additional validation.

## TD-033 - TEST consolidation and release separation

Status: TEST-validated checkpoint.

Do not equate development validation with production readiness.
The application endpoint and database activation remain locked.

Preserve unresolved release conditions in the continuity record.
Do not reopen completed development work without a technical reason.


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


## TD-034 - Initial release scope and social expansion

Status: Approved by project owner on 2026-12-04.

Prioritize completion and deployment of the initial
recipe platform before expanding its social features.

Do not delay the initial launch by introducing the
deferred social functionality.

Basic recipe author attribution is independent of
full public profile and social functionality.

The current security and production-release safeguards
remain mandatory.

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


## TD-035 - Minimal public recipe author attribution

Status: Implemented and validated in TEST.

Expose author attribution through a restricted
SECURITY DEFINER RPC accepting a recipe identifier.

Return data only for published recipes.

Expose only:
- Public display name.
- Verified local avatar path, when available.

Preserve profile RLS and direct-access restrictions.

Display name priority:
1. Display name.
2. Username.
3. Usuario de CociHub.

Only canonical local avatar paths with matching
ownership and existing Storage metadata are accepted.

External or invalid avatar references use initials.
Actual browser image loading remains independent
of database metadata existence.

Use a separate public author service and reusable
visual attribution component.

Compose author attribution before ratings using
the existing public recipe summary component.

The recipe page and rating-control component remain
unchanged.

Do not expose private profile configuration or
classify recipes as official based on administrator role.

Do not introduce full public profiles before launch.

<!-- AUTHOR-ATTRIBUTION-CONSOLIDATION: 2026-12-04 -->

## TD-036 - Community participation quotas

Status: Approved, implemented and technically validated in TEST.

Enforce accepted-operation quotas in PostgreSQL.
Use independent fixed one-hour windows per account
and participation kind.

Limits:
- Ratings: 60 creations or actual changes.
- Comments: 10 publications, including photo publications.

Do not charge unchanged ratings, rejected transactions,
deletions or retries of finalized publications.

Prohibit self-ratings in the database, including administrators.

Keep quota records private.
Serialize competing counter updates transactionally.
Preserve existing atomic publication and image reservations.

Use separate application messages for publication quotas
and pending upload reservation limits.

These quotas are not general HTTP request rate limits.

## TD-037 - Efficient validation and phase consolidation

Status: Approved development approach.

Group compatible implementation, validation and Git operations.
Do not repeat successful acceptance suites without a
technical reason.

Capture long reports in temporary files outside Git.
Show a concise terminal summary and open reports with code.

Frontend replacements remain manual under TD-029.
If a temporary complete frontend source is used, give it
a distinct plain-text filename outside the project.
Do not interpret dependency diagnostics from an external
temporary TSX file as application compilation failures.

An Audit 12 replacement was initially not saved to the
tracked component. Exact source verification and TypeScript
subsequently passed.

When database identity is uncertain, use the verified TEST
session pooler with TLS verification and explicit project
checks rather than relying on SQL Editor context.

Bound database operations with connection, statement and
lock timeouts. Never expose or commit credentials.

Record deferred acceptance explicitly.
Do not count deferred or unexecuted tests as passed.

The owner approved deferring Audit 12 quota browser tests
until release validation on 2026-12-05.

<!-- AUDIT-12-CONSOLIDATION: 2026-12-05 -->

## TD-038 - Bounded public comment pagination

Status: Implemented and technically validated in TEST.

Use keyset pagination with a fixed maximum of 10 rows.
Order by created_at DESC and id DESC.

Preserve full PostgreSQL timestamp precision.
Do not normalize cursors through JavaScript Date.

Use an additional row to determine continuation.
Return the exact visible-comment count separately.

Keep the legacy RPC bounded to prevent an alternative
unlimited public query path.

Preserve the existing legacy execution grants.
Restrict the new pagination RPC to public application
roles, with postgres ownership and empty search_path.

Maintain only one rendered page and a cursor history.
Reload the first page after mutation refresh.
Preserve existing comment and image security contracts.

Cursor pagination is not an immutable cross-request
snapshot. Concurrent changes may alter page composition.

Browser acceptance and large-volume performance
measurement remain release requirements.

## TD-039 - Credential and workflow friction

Status: Agreed direction; credential reuse not yet implemented.

Avoid unnecessary database connections after successful
SQL acceptance.

Prepare secure session-scoped PostgreSQL authentication
reuse when database work resumes.

Do not store passwords in Git, application source,
command history or permanent plaintext configuration.

Preserve TEST project identity and verified TLS.

Group compatible operations and avoid unnecessary
repetition. Continue the mandatory inline frontend
delivery methodology established in TD-029.

<!-- AUDIT-13-CONSOLIDATION: 2026-12-05 -->

## TD-040 - Versioned main recipe image lifecycle

Status: Implemented and validated in TEST.

Use immutable reserved object paths and an image-specific
optimistic revision.

A reservation binds the recipe, requester, expected revision
and exact object path.

Reservation lifetime: 20 minutes.
Active reservation limit: 3 per recipe and 9 per account.
Hourly reservation limit: 30 per account.

Uploads must not overwrite existing objects.

Finalization verifies authorization, reservation state,
current revision and Storage metadata.

ALT-only editing and detachment use conditional RPCs.
Image mutations are prohibited during pending review.

Existing legacy images remain readable.
Their ALT can be updated through the conditional interface.
External execution of the legacy mutation RPC is retired.

No new fixed legacy image attachment is permitted.

## TD-041 - Main recipe image cleanup

Status: Implemented and validated in TEST.

Keep a transactional cleanup queue independent from the
comment image cleanup subsystem.

Reasons:
replaced, detached, recipe_deleted, orphan_detected,
reservation_inactive.

Default grace period: one hour.
Processing lease: five minutes.
Maximum attempts: five.
Retry delays: 1, 5, 15 and 60 minutes.

Preserve completed records and permanent versioned path seals.

Only versioned canonical paths are eligible for automatic
physical cleanup. Preserve legacy orphan records for
separate review.

The private dispatcher permits a single active run.

Storage authorization binds the exact object identity,
metadata version, claim token, worker identity and session.
The permit lifetime is 45 seconds.

Use Storage SDK removal, not direct metadata deletion.
An independent reader must verify absence before completion.
Ambiguous network or authorization errors are not absence.

## TD-042 - Dedicated TEST worker and scheduling

Status: Implemented and activated in TEST.

Use cocihub_recipe_cleanup_worker, separate from the
technical image reader and comment cleanup worker.

Expose only the restricted worker claim and finish RPCs
required by the processor.

The protected HTTP endpoint requires POST, explicit
activation and an independent 256-bit bearer secret.

The cutover is explicitly restricted to the TEST project URL.

Keep technical credentials in ignored private environment
configuration with restricted permissions.
Base64 encoding is not encryption.

The reconciliation runner is private and bounded to
100 objects per page.

Use hourly Supabase Cron for reconciliation.
Cron discovers candidates rather than deleting binaries.

Use the HTTP scheduler from Terminal 3 for local processing.
It requires Codespaces and Next.js to remain available.

A permanent production scheduler, monitoring, failure
recovery and shutdown procedure require separate approval.

## TD-043 - Secure session-scoped PostgreSQL connection

Status: Implemented. Supersedes the pending direction in TD-039.

Use cocihub_test_connect and cocihub_test_psql in Terminal 2.

Verify the linked TEST project reference.
Use the approved session pooler on port 5432.
Require TLS verify-full and the dedicated CA certificate.

Read passwords interactively with echo disabled.
Do not place passwords in Git, chat, logs, command history
or persistent plaintext PostgreSQL configuration.

Keep authentication scoped to the current terminal session.
Restore shell functions when a new terminal is created.

The connection probe uses an explicit read-only transaction.
Subsequent SQL operations require their own transaction
and statement/lock timeout controls.

Do not assume PGOPTIONS is enforced by the pooler.
Unset PGPASSWORD when database work concludes.

## TD-044 - Reasoning effort management

Status: Approved permanent working methodology.

Inform the operator visibly whenever the recommended
reasoning effort should increase or decrease.

- Medium: routine maintenance, straightforward Git
  operations and simple documentary work.
- High: complex implementation, debugging, regression
  and substantial documentary reconciliation.
- Extra high: critical security, permissions, architecture,
  concurrency and destructive-operation design.

The operator changes the product setting manually.
Do not claim to have changed it automatically.

Avoid unnecessary changes of reasoning effort.

## TD-045 - Automatic validation reports

Status: Approved permanent working methodology.

Each validation script must automatically create a
private temporary report.txt under /tmp.

Capture standard output and standard error.
Preserve the actual execution exit code when using tee.
Include an explicit final result and report path.

Open the report automatically using:

code "$REPORT"

This must occur even after failed validation.
Provide the exact path if opening fails.

Do not request a separate report retrieval command
unless recovery from an actual failure is necessary.

A short connection-only probe does not require
a separate validation report.

## TD-046 - Fixed scope and acceptance accounting

Status: Approved permanent working methodology.

Group compatible operations without omitting checks.

Do not expand an agreed main-task roadmap unless a real
critical defect requires it and the operator explicitly
agrees to the scope change.

Subtasks remain inside their corresponding existing task.

Do not credit repeated regression, deployment replay
or already accepted checks a second time.

Preserve historical subtotals where individual evidence
is incomplete; do not fabricate missing tests.

When a script fails after persistent changes, inspect
the actual state before resuming. Never rerun it blindly.

Distinguish application defects from validation-script
expectation mismatches.

Frontend delivery remains governed by TD-029:
complete copyable source in chat and exact code command.
The targeted source transformations used during Audit 14
were bounded exceptions, not a general replacement
of the agreed frontend delivery methodology.

## TD-047 - Final regression and release separation

Status: Accepted for Audit 14 TEST consolidation.

Replay all compatible JavaScript suites and verify
TypeScript, project ESLint and a local production build.

Do not recreate deleted historical fixtures or disable
an activated subsystem solely to satisfy obsolete
pre-cutover acceptance assumptions.

Retain historical SQL execution evidence and explicitly
record which suites were not replayed.

Validate the current database contract separately.

Do not interpret the 842 credited checks as exhaustive
certification of the complete product.

Record remaining warnings and release limitations
without silently expanding the completed audit scope.

The final technical commit is distinct from the
documentation-only consolidation commit.

Do not embed a commit's own unknown SHA inside itself.
Verify the documentary SHA after the push.

Production deployment remains unauthorized.

<!-- AUDIT-14-CONSOLIDATION: 2026-12-08 -->


## Phase 15 interim consolidation — 2026-12-11

This dated section supersedes earlier current-status and next-action statements, without rewriting historical evidence. Technical baseline: `b6f58c1a8e9f8d117e7e10c85ee2c7ba9bc8e42f` (`feat/recipe-interactions`). Scope fixed at 16 main tasks; 11 consolidated (68.75%), with documented acceptance limitations. TEST only; production deployment not authorized.

### TD-048 — Phase 15 bounded technical review
Keep 16 tasks; consolidate confirmed defects, no blanket refactors, no speculative indexes. Historical register gaps remain explicit. Dependency remediation without forced audit upgrades; retain security and release gates.

### TD-049 — Public data access and rendering
Bounded search RPC (page 1–100, offset, exact total, Spanish normalization, stable ordering); public Home max 3 featured + 3 disjoint latest, category counts including zero, related max 24 and public seed only. SECURITY INVOKER, empty search_path, explicit anon/auth grants. Preserve RLS and session validation. React request-local cache, no shared cache of protected/user-specific data. Keep existing indexes absent proven bottleneck. ICU collation pg-delta warning unresolved; Docker catalog-cache warning nonblocking in observed deployment. No forced infrastructure changes.

### TD-050 — Image delivery and preparation
Keep PNG masters and SVG masks; active outline/mark lossless WebP, Mexican artwork WebP Q85. Preserve protected reader, authorization before/after download, private no-store, path reservations, revision checks and cleanup safeguards. Do not blanket-enable Next optimizer for private URLs. Lazy load selected cards; preserve hero priority. Shared browser preparation targets 1600/Q85 recipes and 1200/Q82 comments, preserve original when smaller, avoid enlargement, preserve animated files, reject invalid inputs; 40 MP post-decode limit does not eliminate decoding memory risk. Prepare final MIME/content before reservation. No existing Storage recompression; avatar/hero and AI import unchanged. Targets are optimization, not new Storage limits. Prototype results not full browser or upload certification.

### TD-051 — Portable development and documentary checkpoints
Linux Mint replaces Codespaces for current work; restore existing TEST reader credentials without reset, never disclose secrets; local environment ignored and mode 600. Long scripts delivered as actual downloadable .sh files with private report and exit code, open report in VS Code even on failure. Group compatible operations; verify exact source baselines and manifests, never blindly retry persistent actions. Maintain all five living documents at each consolidated task, with documentation-only commit when needed. Preserve original evidence and incomplete acceptance statuses; no credit inflation. Technical SHA distinct from documentary SHA.

### TD-052 — 15.11 qualified closure
Accepted consolidation of 18 files with manual 13/13 and automated 342/342; Storage read-only checks pass but coverage incomplete (exit 2). Defer independent user/admin upload attribution, authenticated/private delivery, browser waterfall and compatibility to 15.15. No production access or worker activation. No new main task.

<!-- PHASE-15-INTERIM-CONSOLIDATION: 2026-12-11 -->


## Phase 15.12 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Technical checkpoint: `52052dbf19762c4c86785870b646eac6310c552e`; parent `d325385418bc8c4cb4adf0211ff9913e5292535d`. Scope remains 16 main tasks; 12 consolidated (75%) subject to successful documentary commit and remote verification. TEST only; production not authorized.

### TD-053 — Local-only repository modifications
Operator decision 2026-12-12: all code and living document modifications, commits and pushes are performed by the operator in local Linux Mint. GitHub connector read-only; no direct remote writes or commits. At each task closure prepare technical and documentary checkpoints locally, verify exact accepted files, then push without force and confirm remote equality. Preserve historical sections and explicit limitations. Git corruption incident recovered; if recurrence, inspect filesystem/VM before additional development. Never discard unknown local changes.

### TD-054 — Bounded accessibility foundations
WCAG 2.2 AA is a reference, not a certification. Review candidates before modifying; use shared focus indicator, native semantics, programmatic label associations and contextual names. Preserve existing layout when representative responsive checks pass. Avoid redundant tab stops on button-triggered file selectors. Full palette contrast, assistive technology and broader device/browser acceptance remain open. No aesthetic redesign in 15.12.

<!-- PHASE-15-12-CONSOLIDATION: 2026-12-12 -->


## Phase 15.13 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Inventory baseline: `85743d4c359f437ef3de945e75eddee3da5f070c`. 13/16 tasks (81.25%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

Visual handoff decision: preserve original PNG masters, optimized WebP delivery, SVG masks, favicon, accessibility and security contracts. Review literal colors, palette contrast, UI primitive adoption and icon conventions during design; no extraction or deletion based solely on static class repetition or absent direct imports. Static inventory is not runtime appearance or full accessibility certification. TD-053 local-only modifications remains binding.

<!-- PHASE-15-13-CONSOLIDATION: 2026-12-12 -->


## Phase 15.14 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Baseline: `dcc75c80b819295a54e8558e0a88d69b203b6f89`. 14/16 tasks (87.5%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

Restricted asset review decision: production recipe-images remains public in observed dashboard; TEST delivery is private/versioned. This difference is a future deployment gate, not permission to change production now. Exclude comments, avatars, personal hero images and nonpublished recipes. Keep ten original JPEGs in private local library, no Git image assets, no direct app connection to production, no automatic TEST duplication or redistribution. Verify reuse rights and authorize any later selective TEST import separately; absence of detected EXIF/IPTC/XMP is not proof of no private metadata. Preserve originals and evaluate non-destructive crops/focal points during design: 16:9 generally retains composition, 4:3 useful for soup and larger cards, 1:1 for detail/compact thumbnails. Suggestions, not final design. TD-053 local-only modifications remains binding.

<!-- PHASE-15-14-CONSOLIDATION: 2026-12-12 -->


## Phase 15.15 consolidation — 2026-12-13

This section supersedes earlier current-status and next-action statements, preserving historical records. Baseline: `9d819a22d28bcead7ab78a6b113391b5355bc068`. 15/16 tasks (93.75%) upon successful local documentary checkpoint and remote verification. Scope remains fixed at 16; TEST only; no production launch authorization. Official accredited register: **911/911 (842 historical + 69 new identified criteria, counted once by test layer)**, with incomplete individual traceability of part of the historical subtotal explicitly retained. This is a cumulative register, not a single 911-test run.

Regression evidence handling: required current evidence must match known hashes; missing historical originals are recorded as limitations, not recreated. Existing /tmp report references are historical, not durable. Store new bounded reports, manifests and non-secret diagnostic evidence privately under `~/.local/state/cocihub/evidence/`, outside Git. Keep raw credentials/session tokens out of reports and commits. V1 historical JSON dependency, V2 strict Content-Length assumption and V2 missing A/B artifacts are diagnostic-script issues. V3 accepts valid complete chunked HTTP/1.1 framing, validates sizes/signatures/decoding and security headers, retains exit 2 and its misleading ERR trap message; no application change. No further V4 required solely for historical absence. The 69 credit allocation is a documented layer-specific decision; no replay/overlap credit. Local-only repository modification rule remains binding.

<!-- PHASE-15-15-CONSOLIDATION: 2026-12-13 -->


## Phase 15.16 final handoff — 2026-12-13

This section supersedes earlier current-status and next-action statements; historical records remain intact. Entry checkpoint: `0750a0ec62a0b172dfd955481cc9ab97a247034c`. Scope: 16/16 (100%) only upon successful local documentary commit and remote verification. No application changes, new tests, migrations, worker activation or production deployment in this documentary task. 911 accumulated criteria (842 historical + 69 distinct), not a single 911-test run.

Final handoff preserves technical contracts; design suggestions require operator approval. No public image access workaround, shared identity cache, destructive asset crop, automatic primitive deletion or production import. All local-only modifications and persistent private evidence rules remain. README distinguishes current TEST from production. Prompt is continuity guide; living docs prevail. Release gates remain, including pg-delta ICU warning, remaining log/env review, worker credentials, bucket discrepancy and rights.

<!-- PHASE-15-16-CONSOLIDATION: 2026-12-13 -->

## Phase 16 — Fuselage incremental checkpoint (2026-12-13)

Entry checkpoint: `9edfebc1ec969fce0d28470cd5fba74f5c53a46c` (15.16). This is an incremental Phase 16 fuselage checkpoint, not a phase closure, release approval or deployment. Local TEST only. Historical limitations and release gates remain. New checkpoint becomes consolidated only after local commit and remote SHA match; do not infer its own SHA. Official accrued criteria remain **911/911** (842 historical + 69 distinct); zero new credits at this checkpoint, pending explicit deduplication and accreditation. 47 satisfactory operator observations across 48 entries (one V1.2 color observation resolved via CTA); not 47 distinct new tests.

Eight final source paths verified from original Git blobs and the approved generators. Latest V1.4 ESLint/TypeScript PASS; combined optimized build exit 0, 33/33 generated, compilation 3.2 s, TypeScript 28.4 s, TEST public URL verified. Build emitted three `PUBLIC CATEGORY SUMMARIES RPC ERROR` and one `PUBLIC HOME SELECTION RPC ERROR`. Operator reported 5/5 runtime checks (Home real data, categories, catalogue, sitemap dynamic routes, no new RPC messages during those checks). Cause unknown; possible prerender/request context interaction is a hypothesis only. Track as `P16-RPC-01`, non-blocking for this graphical checkpoint, review before release. No change to RPC services or permissions. No new SQL, migration, worker activation, dependency change or production access; previous 347 JS and 141 migrations are historical evidence, not rerun in this checkpoint. Not a new comprehensive accessibility, security or performance certification.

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

<!-- PHASE-16-CATEGORIES-PARTIAL-CHECKPOINT: 2026-12-15 -->


## Phase 16.04.D — Custom category iconography V1.0 (2026-12-15)

Entry checkpoint `a0ca49a309de95ca794faf986acbfd6671acd117`. Artistic acceptance by Sergio and Sandra, followed by user-reported localhost ICO-M01–08 PASS (8/8). Installed 31 approved transparent 128×128 WebP illustrations, rendered at 56×56 in the public category index only; 15 ingredient, 15 preparation and 1 style. Original PNG masters preserved outside this implementation. Eleven cultural flags, existing panoramic headers, Home, category detail and data/pagination contracts preserved. No new query, migration, production deployment or worker activation. Normalized configured category names select explicit static artwork; cultural guard and legacy fallback retained. No activation on other surfaces without separate visual acceptance.

Installation report `phase16-category-icons-v10-Zp7bFa/report.txt`, SHA-256 `1a246382a2d1033545bc7be3a256ad6ea8471e9c342b0a75bf15fa7711f0e5e6` (verified against all 33 accepted written-file hashes). Targeted production-mode TEST build completed; HTTP checks 36/36 (31 exact icon bodies and five pages), 31 index image references at 56×56, 11 cultural links. Public RPC diagnostic messages: build 4, targeted runtime 0; counts are log observations, not root-cause analysis. Previous 38 category manual checks + 8 = 46; accumulated 168 + 8 = 176 satisfactory manual observations. 911 historical distinct criteria unchanged. No extra manual or load-test credit from HTTP checks.

P16-CAT-ART-01 resolved for accepted public-index scope, conditional on successful final commit/push verification. 16.04 planned interventions complete after checkpoint, with outstanding P16-RPC-01 and live multipage validation (>24 real published recipes in a category) retained as release obligations. Five cultural paintings still pending where no artwork exists; approved fallback remains. No release authorization or automatic reconciliation of other main-action counts. Next proposed action 16.05.00 search/catalogue diagnosis, then CH-MET-001 proposal/demo/approval workflow. Do not invent a future SHA; verify HEAD and remote. Terminal 3 remains stopped.

Decision: 31 explicitly registered static WebP assets by normalized category name, 56px index display, empty alt as decorative adjacent label, no image optimization runtime dependency. Preserve fallback and flags.

## Phase 16.05 — Search and catalogue checkpoint (2026-12-16)

Entry checkpoint `819eed8569a75fabd4326f0718003c1f31ce6199` (branch `feat/recipe-interactions`), CociHub-TEST. 16.05.00 diagnostic; 16.05.B catalogue search; additional Home iconography; 16.05.C filters/order; 16.05.D responsive grid; 16.05.E numbered pagination and recovery; 16.05.F CP-01/02 build and HTTP integration. All planned implementation blocks accepted within available TEST scope; final documentation and normal local commit/push verification (CP-03) are required before the new checkpoint is authoritative. Phase 16 and release remain open.

Sergio reported SRC-M01–10 10/10, FLT-M01–12 12/12, GRD-M01–08 8/8 and final graphical acceptance 5/5 PASS; 35 explicitly numbered manual PASS observations, separate from the preceding 176 observations (211 raw reported observations if accumulated, not distinct criteria). Home illustrated cards separately accepted by screenshot; pagination screenshots and continuation approved, but no separately asserted 10/10 pagination checklist. Historical 911 distinct criteria unchanged; no duplicate credits for HTTP or isolated tests. Final graphical acceptance covers desktop without order-selector horizontal overflow, tablet, mobile, clear/dark states and browser console as operator-reported, not direct automation.

CP-01 production-mode TEST build on Next.js 16.5.1/Turbopack: compiled 16.4 s, TypeScript 17.5 s, static generation completed 33/33; ESLint and TypeScript PASS, exact eight pending source paths unchanged. CP-02 compiled local loopback server: 31/31 HTTP requests (30 expected 200, one expected 400; JSON/no-store contract), two published recipes and two cards; five invalid page inputs returned first-page data; filtered and unfiltered recovery targets followed, query preservation checked; seven order options, Home/categories/sample category/recipe and sitemap responsive to HTTP. No production deployment. P16-RPC-01 stays open: four build messages (three category summaries, one Home selection); zero during targeted runtime. Root cause not established; no full security, load or production certification.

Release gates retained: real catalogue with >24 published recipes; genuinely empty unfiltered catalogue; real category with >24 published recipes (separate gate); P16-RPC-01; historical outstanding release/security/accessibility obligations. No synthetic fixtures, DB mutation, migration, production action, dependency or worker activation. Five outstanding cultural paintings retain the approved fallback; 31 existing static WebPs, flags and panoramas preserved. No unrelated main-phase count reconciliation or release authorization.

Reuse the existing standalone autocomplete via embedded mode inside shared GET form; clear uses independent empty GET form. Ordering auto-submits through that form, retaining input/filter values and omitting page; seven existing order enums, service unchanged. Catalogue-only 3/2/1 CSS grid, shared card unchanged. Pure catalogue URL/page helper reuses existing category bounds/window functions: 24/page, safe offset bound, invalid input internal first-page fallback (URL may remain), valid out-of-range state with last/first recovery links preserving filters, separate invalid search/filtered empty/unfiltered empty. No RPC/SQL/RLS changes. Home illustrated opt-in reuses 31 approved assets; no icon generation or runtime dependency.

## Phase 16.06.00.R — Theme bootstrap and dynamic 404 recovery checkpoint (2026-12-16)

Entry checkpoint `0e6786b76f32370e724afe707a179a847f52dd8a` on `feat/recipe-interactions` (local CociHub-TEST). Both 16.06.00 diagnostic versions stopped on the recipe-specific raw HTTP HTML 404 contract, while two published recipe details rendered their core sections. Operator browser screenshots subsequently showed the custom recipe 404 and exposed the React inline-script warning and nonworking theme control. Preserve the two original failed reports; do not retrospectively mark the raw-HTML contract PASS.

16.06.00.R1: only `src/app/layout.tsx`, `src/lib/theme/theme-bootstrap.ts` and new `src/components/layout/theme-bootstrap.tsx` were changed. ESLint, TypeScript, 20 isolated initial theme cases, remount/storage/system handling and SSR markup checks passed. The root supplies trusted, self-contained early script source to the React bridge; the server emits it for early initialization and a fresh client mount restores the theme through the layout effect without rendering a client-inserted script. The runtime refreshes the current root and avoids duplicate listener sets. No changes to theme selector UI, CSS, route notFound(), recipe data/permissions or artwork.

16.06.00.R2: CP-01 ESLint and build PASS with Next.js 16.5.1 in production mode against TEST; four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime. CP-02 completed ten GET requests (seven HTTP 200, three HTTP 404). Both real published recipe details checked core sections, guest gates, share labels, allergen warning/coverage and related bounds; allergen coverage remained incomplete for both, not a nutritional or safety certification. Six raw HTML responses emitted one early theme script and the emitted implementation passed ten isolated preference/system combinations (reused identical script evidence, not 60 distinct criteria). Home, category index, existing recipe mask and sitemap regression contracts passed.

Sergio confirmed the seven DEV checks THM-R01–THM-R07 and all five final local production-mode TEST checks THM-CP02-M01–M05 (12 operator-reported PASS observations, not 12 new distinct audited criteria). The final five cover Home/selector, published detail/theme, dynamic recipe 404/theme/reload, global 404/recovery and console. These are operator-reported manual checks; GET and isolated JavaScript are not browser hydration, first-paint or independent browser certification.

Two technical observations remain open: P16-RPC-01 (four build diagnostics, zero targeted runtime diagnostics; root cause unresolved); dynamic recipe 404 raw HTML discrepancy (both request profiles returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script; global 404 returned complete custom markup and anchor). Dynamic recipe browser functionality is accepted by the operator, but the original raw-HTML contract is explicitly NOT certified. Keep the distinction in future SEO/SSR review. Existing live multipage, empty catalogue, food data, security/accessibility and other release gates remain open. No fixtures, DB mutation, migration, production deployment, worker activation or unrelated scope changes.

Consolidation is conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next: 16.06.01 recipe-detail editorial design, following proposal/demo/feedback/approval before implementation.

Retain the server early theme source and client layout-effect bridge, one listener set per document, safe storage fallback and fresh document root refresh. Preserve Next.js notFound() and HTTP 404; do not change 404 status to disguise a raw HTML problem. Keep raw dynamic 404 observation separate from functional theme repair.

## Phase 16.06.01 — Recipe detail editorial V1.2 checkpoint (2026-12-16)

Entry checkpoint `00835b87909a7e4cd73de9b7c5a04368851a7127` on `feat/recipe-interactions` (local CociHub-TEST). V1.0 editorial recipe detail accepted by Sergio and Sandra after proposal/demo. Four exact implementation paths: public recipe slug page, global CSS (scoped detail rules), recipe ingredients component and new print button. Preserved original data fetching, metadata, 404, allergen warning/coverage, engagement and guest gating contracts; protected services, theme recovery, related cards and approved assets remain unchanged. Hero uses an unmasked recipe photo; original mask asset remains retained. Ingredient checklist is local view state, not persistent favorites; original scaling rules are unchanged. V1.1 widened the editorial desktop container and adjusted margins; V1.2 increased detail typography while preserving earlier CSS as an exact prefix. No Home/catalogue redesign, fabricated recipe data or new dependencies.

Operator-reported DEV acceptance DET-M01–DET-M13: 13/13 on V1.0 (header/photo, times/servings, quantity scaling/reset, ingredient checklist/progress/reset, steps, section navigation, additional info/allergens, community/related cards, sharing/printing, both themes, responsive layout and regression). Subsequent V1.1/V1.2 refinements received aesthetic feedback and final V1.2 visual acceptance. No fresh 13/13 functional run on V1.2 or independent browser regression is asserted. Keep 911 historical distinct criteria unchanged; record these 13 operator observations once without reconciling historical aggregate action/observation counts here.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS, public URL and public-key format/role guard (not full environment attestation), exact accepted paths/hashes before and after the build. Four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime; P16-RPC-01 remains open, root cause not established.

CP-02: 12 completed targeted GET requests (nine expected HTTP 200 and three expected HTTP 404); two real published recipe detail samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions control present in both. Both passed raw HTML editorial structure, anchor/print labels, initial checklist/progress, guest gates, share labels and allergen warning/coverage contracts; coverage incomplete in both (not food safety certification). Two local compiled CSS deliveries and markers verified, not computed style. Six HTML responses emitted an early theme script passing ten isolated preference/system combinations; repeated cases are not distinct criteria. Home, category index, existing mask and sitemap checks passed. Controlled local server stopped.

Dynamic unknown recipe returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 returned HTTP 404 with custom raw H1/recovery and noindex. Browser-like headers are not browser JS/hydration, first paint or visual evidence. Preserve prior operator theme/404 acceptance and the original failures. Real multipage, empty catalogue, food data, accessibility/security, final cross-browser/production-mode interaction regression and other release gates remain open.

Scope consolidation conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next approved main scope 16.07 Mi CociHub: diagnosis and proposal/demo/feedback/approval (CH-MET-001) before implementation. No fixtures, DB mutation, migration, production deployment, worker activation or full release authorization.

Keep scoped, additive detail CSS, existing recipe services and scaling behavior; no persistence for ingredient checkmarks. Preserve dynamic notFound() and HTTP 404. Do not bypass guest gates or hide incomplete allergen coverage. Store cleartext reports privately outside Git, mirror them to the terminal without opening a new application.

## Phase 16.07 — Mi CociHub editorial checkpoint (2026-12-17)

Entry checkpoint `5da9ba569639633f3329414e124da6f5de5eb1ee` on `feat/recipe-interactions` (local CociHub-TEST). Consolidate 16.07 design scope after verified documentation and clean local/remote checkpoint; not a full release sign-off. 22 accepted source paths: 18 tracked modifications, four new files; eight living documents appended separately. Preliminary diagnosis 16.07.00: 107 baseline Git blobs, five private guest routes, no live authenticated safety certification. Original application identity, public header/theme, existing auth, queries, actions and moderation contracts retained.

16.07.01 Mis recetas editorial V1.0: genuine own-recipe data, status filters and counts, search/order, card/list views and current-page state; existing published-edit server action with explicit inline confirmation. 16.07.02 Mi perfil V1.0: original welcome card, avatar/data forms and image origin controls retained; six provisional oil illustrations in one approved WebP sprite, original preset identities and gradients retained. R1 verifies exact installed files following duplicate-run STOP. R2 ranks automatic image candidates by validated session identity (per-user fallback if unavailable) and advances through inaccessible images; operator retest of PER-M09 still failed. P16-PER-01 remains OPEN/DEFERRED by operator; no claim of correction. 16.07.03 Mi CociHub V1.1: editorial dashboard, real recent recipes, four status counters and quick links, no modal substitutes; V1.0 test fixture STOP retained, V1.1 corrected test stub without changing proposal bytes. V1.2 shortened desktop fade, mobile gradient and image selection behavior unchanged. 16.07.04 editor V1.0: wider layout, thumbnail, mobile step disclosure, original help content/styles retained apart from responsive placement; approved artwork, theme-aware feedback, real inputs/actions, original save/continue/review gates, no autosave or new database query.

Operator-reported TEST browser acceptance: REC-M01–M10 10/10; PER-M01–M08 and M10–M14 13/14 with PER-M09 FAIL after R2; HUB-M01–M12 12/12 on V1.1 and separate V1.2 fade visual approval (not a fresh 12/12); EDT-M01–M15 15/15, no observations. Total 50/51 distinct operator criteria; one deferred failure. Proposals approved by Sergio and Sandra. Do not modify or reconcile historical aggregate counters here; these are phase-specific observations.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS; public URL/key format and role guard (not full environment attestation), exact accepted paths/hashes before/after. Four targeted public RPC/data diagnostic lines in build, zero in controlled runtime; P16-RPC-01 OPEN, root cause not established.

CP-02: 59 completed targeted GETs: 42 HTTP 200, 14 HTTP 307 (five unauthenticated private routes plus all nine editor-step queries to a placeholder UUID; expected session-required redirect), three expected HTTP 404. Login GET 200, no login submitted. All 31 original category WebPs + one profile preset sprite delivered byte-for-byte. Two published recipe samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions controls both present; editorial/guest/allergen contracts PASS, coverage incomplete (not food safety certification). Two compiled CSS deliveries, six HTML early-theme script checks with ten isolated preference/system cases (not distinct new criteria). Home, category index, catalogue, recipe detail, sitemap and original mask regressions passed. Local controlled server stopped. No real authenticated production browser interaction or RLS isolation verified by these GETs.

P16-RPC-01 follow-up, 2026-12-17: operator reported two public RPC console messages on localhost (Home selection and category summaries) plus the resulting Home error. Inspected shared server-client path and both catch blocks hide the original exception; neither cause nor a fix is inferred. Diagnostic V1.0 run 2T1egW: both public RPCs returned HTTP 200 in isolated DEV and production settings (42 categories, two public recipes, featured/latest 1/1); three guest localhost probes returned ECONNREFUSED, so exit 1, not a failed RPC. After starting DEV server, run jgfZoq: all four isolated anonymous read-only RPC GETs again returned HTTP 200 and all three guest localhost GETs (Home, categories, catalogue) returned HTTP 200 with expected HTML markers and no tested error markers; exit 0. Both used .env.local, TEST URL/public-key guard and DNS succeeded; source blobs, Git status/diff/index/HEAD unchanged, 22 pending paths. This is a bounded diagnostic, not equivalent to actual SSR POST RPCs, authenticated cookies, real browser console or Next prerender/request context. No new authenticated browser decision or final root cause has been reported, so P16-RPC-01 stays OPEN and must be investigated before release. No source or DB changes were made by either diagnostic. Preserve both STOP/PASS reports separately.

Dynamic unknown recipe HTTP 404 with raw marker/noindex, no raw H1/recovery anchor/early theme script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 delivered custom raw heading/recovery and noindex. Browser-like headers are not real browser execution, hydration, first paint or computed styles. Real multipage, RLS/account isolation, authenticated production saves/uploads/review transitions, accessibility/security, and other release gates remain open.

Next approved main scope: 16.08 authentication diagnosis, then CH-MET-001 proposal/demo/operator feedback/approval before changes. No fixtures, DB mutation commands, migration, production deployment, worker activation or authorization for release. No invented checkpoint SHA; record actual local/remote SHA in private checkpoint report after explicit CP-04.

Preserve source-level scope, current-page collection state (no fabricated data), original profile preset identifiers, R2 automatic ranking/fallback implementation with unresolved behavior explicitly deferred, exact manual hero controls, original form actions and moderation rules. Preserve original public RPC services during diagnostic; distinguish local connectivity from RPC failures and capture original exception safely if reproduced. Retain private evidence outside Git, display TXT in same terminal.


## 2026-12-20 — Phase 16.08 authentication consolidation and P16-RPC-01 R1

Entry checkpoint: `dc9cd3f3530251927f55462ebc423b58e948e60c`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. The 16.08 scope is accepted in TEST; consolidation is conditional on the explicit commit and verified local/remote SHA equality and clean tree. No future checkpoint SHA is presumed or production release authorized.

Operator reports: AUT-M01–M12 12/12 editorial acceptance; password recovery 6/6 real TEST criteria; successful registration/email confirmation and received password-change notification; COR-M01–M12 12/12 secure email change; ART-M01–M09 9/9 final artwork acceptance. These are scoped operator reports, not independently rerun browser or security certification. Do not double-count the 39 named criteria into earlier totals; main-action accounting still requires explicit reconciliation.

Technical evidence: initial 16.08 validation STOP (build exit zero but known RPC markers present); R1 later PASS with Node 24, Next 16.5.1, lint/noEmit/build in production mode against TEST with both experimental flags disabled, two isolated anonymous SSR SDK POSTs HTTP 200 with valid shapes, and 20 bounded guest GET contracts. R1 moves client acquisition outside the catch in the two public RPC services only. This avoids swallowing initialization/control-flow exceptions; mocks confirm propagation and existing RPC result/error behavior. No original exception type was captured. P16-RPC-01 remains OPEN (prerender symptom recovered in this bounded build; original authenticated browser incident/root cause not verified). Retain earlier STOP and PASS reports, not just the successful result.

P16-PER-01 remains OPEN/DEFERRED; original raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), authenticated production workflows, actual Google OAuth/complete-profile workflow, RLS/account isolation, accessibility/security, and other release gates remain open. No schema/migration, policy, dependency, worker or production configuration changes are authorized by this consolidation. The TEST-only password recovery and email-change capabilities stay disabled in production mode until a separate reviewed enablement/release step.

TEST provider configuration (operator-managed, outside Git): Resend sending-only TEST key scoped to verified `mail.cocihub.com`, SMTP host `smtp.resend.com`, port 465, user `resend`, sender `notificaciones@mail.cocihub.com`, display name CociHub TEST. The earlier SMTP 550 rejection was due to the unauthorized `cocihub.es` sender domain; corrected sender yielded real delivery. No key/password, user email, raw OTP, recovery URL or session token belongs in Git or evidence intended for sharing. Corporate registration/confirmation, recovery, password-changed notice, and email-change templates use the official public TEST logo (`https://vvceibaxtpljppibrwyk.supabase.co/storage/v1/object/public/email-assets/cocihub-email-logo.png`). TEST recovery allowlist: exact `http://localhost:3000/auth/recovery`; change-email template uses the revised code-based format. Preserve these as TEST configuration, not as production defaults. Password-change notification and Secure email change are enabled in TEST per operator; production settings not changed or certified. Retain private template backups/configuration, use separate credentials per environment, and verify exact production allowlists/templates before any future activation.

Recovery requires explicit DEV TEST flag `COCIHUB_PASSWORD_RECOVERY_TEST_ENABLED=1`; email change requires `COCIHUB_EMAIL_CHANGE_TEST_ENABLED=1`. Recovery uses the separate fixed handoff route `/auth/recovery`, short HttpOnly cookie and fresh nonpersistent client; only validated POST verifies recovery OTP and updates the password. Provider expiry/single-use, identical public request response (minimum floor, not full timing protection), attempted global refresh-token revocation (access JWTs may remain valid until expiry), and explicit revocation failure warning retained. Email change is protected, requires current password and separate confirmation codes for old/new email; no change after only one code, local sign-out after completed change. Operator reports reverse order, invalid/expired/reused codes and profile/recipe/photo preservation PASS. Rate limiting/abuse, logging redaction, session-revocation and production enablement still require separate release review.

R1 scope: `src/services/recipes/public-home-recipe-service.ts` and `src/services/categories/public-category-service.ts`. Preserve existing actual RPC handling and data validation, propagate client creation exceptions instead of catching them as RPC failures. No changes to shared Supabase server client, SQL, public data functions or RLS. Next diagnostic if the original authenticated symptom recurs: capture the real request/prerender exception safely (no cookies, secrets or tokens in shared logs), distinguish client initialization from actual RPC errors, and add targeted authenticated regression evidence. A successful anonymous build does not prove root cause or full incident closure.

Follow the explicit two-step checkpoint: documents only, then exact staged/committed path and hash guards plus normal push. Preserve all prior evidence and the existing branch; no broad staging, force push or automatic reset.


## 2026-12-21 — Phase 16.09 administration and native traffic TEST checkpoint

Entry checkpoint: `5e9d5ad47a10b8e1c2bde9c60f2c1f6fbc21dcd1`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. Admin shell, scoped editorial integration and initial native pageview analytics are accepted by the operator in TEST, subject to the explicit documentation + checkpoint verification. No future checkpoint SHA presumed, no production release authorized, no automatic reconciliation of the historical main-action counter.

16.09.00 bounded admin diagnosis: 81 selected Git blobs, seven guest redirects, existing isolated food-catalog query/schema tests; no authenticated authorization proof by diagnostic script. 16.09.02 A shell: operator ADM-M01–M14 PASS (14/14 reported). B1 recipes/categories and B2 ingredient/comment pagination installed with lint/noEmit PASS; additive B2 migration reported applied in TEST, R1 sidebar contrast fixed. Operator approved the editorial appearance and later reported everything perfect; individual B1/B2 real write/role/RLS cases not independently certified. Do not equate scaffold/navigation items with implemented instrumentation.

16.09.03 A: traffic V1.0 static contracts, lint and noEmit PASS; operator verified exact SQL SHA-256 and executed the additive migration in CociHub-TEST. Screenshots show 6 then 18 registered public pageviews, source counts 4+2 then 16+2, observed recipe/category ranks, 7/30/90 ranges and both themes. P16-MET-01 recoverable React hydration error localized to two SVG titles; traffic chart R1 V1.1 uses one interpolated text child in each title, preserving the rest. Six installed React SSR markup cases, lint and noEmit PASS; operator reports browser correction and persistence successful. SQL privilege matrix matches all nine expected cells; transaction-local authenticated non-admin test returned PASS: user rejected by the read RPC; admin browser reads succeeded. Operator reports control of access works. These observations and SQL screenshots are manual evidence, not independent browser/security reruns or cumulative registry credit.

P16-PER-01 remains OPEN/DEFERRED; original P16-RPC-01 authenticated incident/root cause OPEN; raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), actual Google OAuth/profile onboarding and production release gates remain open. No new build, full regression/load, direct REST authorization suite, distributed abuse protection, legal/privacy/consent determination, exhaustive editorial write/RLS or production validation certified by this checkpoint. No production migration/deployment, worker activation or legacy-key deactivation authorized.

DEV TEST only: `COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED=1` for B2, `COCIHUB_TRAFFIC_TEST_ENABLED=1` for capture and admin read. Traffic gate requires NODE_ENV development, exact TEST project URL, loopback origin, modern publishable key format and dedicated server-only `COCIHUB_TRAFFIC_TEST_SECRET_KEY`. Operator enabled new Supabase API key system alongside legacy keys; never store actual keys, session tokens or passwords in Git, logs or shared evidence. New keys were supplied in the terminal via read/export; no .env edit reported by installer. Do not deactivate legacy keys until a separately verified migration.

Additive files: `20261220163000_admin_editorial_pagination_v2.sql` (two versioned read RPCs) and `20261220180000_traffic_analytics_v1.sql` (private daily aggregates + budget, two restricted RPCs). Manual TEST SQL only, no migration execution by scripts; B1 category association precheck not transactional. Traffic records five rendered public routes only; on visible client mount, no raw referrer URL/query, identity, cookie or persistent visitor ID sent; referrer category approximate, DNT/GPC respected. Public collector accepts strictly bounded payload, local same-origin checks, process-local 120/min rate and DB cap 10000 accepted writes/day. This is not a distributed bot/abuse guarantee. Rolling 180-day retention performed on first accepted event of day, not scheduled. Privileged server key only for collector RPC; admin read uses ordinary session with role check. Matrix (read RPC, write RPC, private schema USAGE): anon F/F/F, authenticated T/F/F, service_role F/T/F. Read RPC independently checks auth.uid and is_admin, tested with simulated real non-admin profile and expected 42501 Not authorized. No broad claim about service_role access to other project data or overall RLS/security certification.

Traffic chart R1 exact change: only src/components/admin/admin-traffic-panel.tsx, replace two fragmented SVG title child lists with single strings. No suppressHydrationWarning, data changes or SQL reexecution. Do not store fake fixtures or inferred unique visitor/active counts. Production analytics remains disabled by DEV gate until separate design/security/privacy/operational review and explicit release approval.

Use explicit two-step checkpoint (documentation only, then reviewed exact source/document commit and ordinary push). Preserve previous reports, no broad staging or automatic reset.


## 2026-12-21 — Phase 16.09.03 B–D: community, service health and administrative audit TEST acceptance

Entry checkpoint `8f4b4b7a6bc3e96ff1bea86aa0a93cc750077d8b`, branch `feat/recipe-interactions`. This record supersedes the earlier next-step proposal, not historical evidence. Community V1.0, service health V1.0 and administrative audit V1.0 have scoped operator acceptance in DEV/CociHub-TEST (`vvceibaxtpljppibrwyk`), with installed static contracts, lint and TypeScript noEmit PASS. Their cumulative implementation is exactly 15 unstaged paths before this documentation action (one modified admin page and 14 new paths). Three additive SQL files have been applied in TEST, not production. Eight living documents append this dated record; the new commit and push remain a separate explicit action. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This is scoped TEST acceptance, not full production, security, availability, privacy, load or regression certification. Preserve all earlier release gates and evidence, including P16-PER-01, the original P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding, authenticated workflows, responsive/accessibility, retention/abuse/privacy/consent, and production bucket/configuration/cutover/backup/worker verification. No build, worker activation, mail, production migration or deployment performed for this closure.

### Technical contracts and isolation
Three exact additive migrations: `20261221130000_admin_community_v1.sql` (`public.admin_get_community_v1(integer)`), `20261221143000_admin_service_health_v1.sql` (`public.admin_get_service_health_v1()`), `20261221160000_admin_audit_v1.sql` (`public.admin_get_audit_v1(integer)`). Each restricted read RPC independently checks `auth.uid()`/`public.is_admin()`, security definer with empty search path and qualified references, revoke execution from PUBLIC/anon/authenticated/service_role then grant authenticated only. Existing table grants/RLS unchanged; no privileged service key for these three read paths. `authenticated` EXECUTE is not equivalent to administrator authorization. TEST-only server gates require development, exact TEST project, loopback origin and publishable-key validation. Enable with `COCIHUB_COMMUNITY_TEST_ENABLED=1`, `COCIHUB_SERVICES_TEST_ENABLED=1`, `COCIHUB_AUDIT_TEST_ENABLED=1` alongside existing editorial/traffic flags and their separately supplied credentials. No permanent env changes required. Use only environment variable names in docs, never values of secrets. Scope of audit Service and community metrics remains partial, as described above; do not extend these to production by bypassing gates.

### Adopted terminal workflow for future TEST migrations
Operator has requested terminal-based exact-file application rather than manual SQL-editor copy/paste. VM has psql 14.25; Supabase CLI not installed. Use a separate operator-approved script/command for a specific NEW versioned migration, pin SHA-256 from the installer, verify its exact contents and clean expected Git state, and stop if hash/target/precondition differs. Verify project ref and session-pooler host against CociHub-TEST Connect; current known TEST host `aws-1-eu-west-1.pooler.supabase.com`, port 5432, user `postgres.vvceibaxtpljppibrwyk`, database `postgres`, local CA `$HOME/Descargas/prod-ca-2021.crt` (confirm certificate is authentic, path exists). Use `PGSSLMODE=verify-full`, explicit `PGSSLROOTCERT`, `PGCONNECT_TIMEOUT=10`, `psql -X -W -v ON_ERROR_STOP=1`, with explicitly pinned host/port/user/database; clear conflicting PostgreSQL connection/service/hostaddr/options/password variables and disable GSS encryption when enforcing TLS. Prompt for DB password locally; do not embed it in command line, shell history, env files or evidence. Never ask for secrets in chat. Do not bypass certificate checks to solve connection issues. If a password is lost, check dependencies before any separate credential rotation; this closure does not certify those dependencies.

Preflight expected absence/required schema and roles; stop if an existing object or mismatch is found instead of overwriting. Run the exact transaction-bearing SQL file only once; use fail-fast pipeline and private evidence (umask 077), verify resulting signature, grants, expected admin output and simulated nonadmin rejection. A successful DDL transaction is not equivalent to migration-ledger reconciliation or live acceptance. Keep the failed login record if retained and distinguish from successful DDL. Do not rerun previous migrations, use `supabase db push`, repair migration history, reset credentials, activate workers, or target production automatically. Reconcile manually applied migration versions and deployment procedure in a separate release-gated review. This documentation/checkpoint script makes no database connection.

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


## 2026-12-21 — Phase 16.10: informational and legal design V1.0 acceptance

Entry checkpoint `7d2fc54c50db985f895f96cb984e20c0fcb38875` on `feat/recipe-interactions`. Scoped visual/functional DEV/TEST acceptance of the approved CH-MET-001 proposal/demo and local implementation. Operator supplied the successful 16.10 apply report (UTC 2026-12-21T20:26:14.787951+00:00) and subsequently confirmed “Todo está correcto :D” in chat following the local acceptance checklist. This is general operator acceptance; no individually itemized browser results or post-change screenshots/console were supplied with that confirmation. It is not independent certification. The exact eight implementation paths and original checkpoint are verified by the closure script. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the design scope only, not the substantive legal review or production approval. All existing release gates remain open, including P16-PER-01, original P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

### Implementation contracts and boundaries
Exactly five modified and three new files: four public route pages, shared legal page layout, two scoped CSS modules and `legal-section-index.tsx`. Shared layout renders static semantic navigation/sections; lightweight client index uses scroll/resize/hashchange/ResizeObserver and requestAnimationFrame with cleanup. Section anchors remain native and usable without the active JavaScript indicator. `aria-current` marks the selected document and active section. No global CSS, shared public layout, header/footer, dependencies, environment configuration, migrations, auth changes or analytics activation in this increment. Existing header/footer navigation and legal metadata were intentionally preserved.

Substantive legal open scope: confirm actual operator/controller identity and contact details, real processing purposes, providers and transfers, retention and rights handling, actual cookie/storage/analytics inventory and applicable consent mechanism; review policies against current implementation and applicable requirements before publication. Do not treat the displayed provisional wording as final, fill placeholders with invented values, or activate consent/analytics on the strength of the visual acceptance. Actual HTTP status and canonical HTML/SEO evidence remain separate (including checking inherited public-layout metadata on rendered routes); no canonical change here.


## 2026-12-22 — Phase 16.11: responsive diagnosis and targeted accessibility V1.0 acceptance

Entry checkpoint `a4ed8f654e36aba28022e88785a7e71fbd8283fb` on `feat/recipe-interactions`. Scoped 16.11 DEV/TEST acceptance: representative responsive diagnosis followed by the approved 16.11.06 intervention under CH-MET-001. Operator supplied the successful apply report (UTC 2026-12-22T08:33:55.506138+00:00) and confirmed in chat, “las pruebas que me pediste estan hechas, funcionan bien”. The exact five implementation/test paths, prior 16-path checkpoint and private evidence are verified by the closure script. This is general operator acceptance of the requested manual checks, not independently observed browser/assistive-technology testing. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the scoped responsive/accessibility design work only, not full accessibility, security, legal, performance or production certification. All prior release gates remain open, including P16-PER-01, historical P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

### Technical decisions
- `src/components/layout/public-header.tsx`: account summary accessible name includes the visible greeting/display name and menu purpose (native disclosure retained).
- `src/components/admin/admin-shell.tsx`: trigger ref and shared Escape handler for the open mobile trigger/nav; close, prevent default/stop propagation and return focus. Existing navigation, permissions and logout behavior unchanged.
- `src/app/admin/page.tsx` + `src/app/globals.css`: scoped `a.cocihub-admin-new-recipe` rule avoids inherited anchor text color overriding the action palette. Reuse existing approved header-action colors: light #a63f25 / #ffffff (6.25:1), light hover #84331e / #ffffff (8.49:1), dark #f08b6c / #1c1917 (7.17:1), dark hover #ffae94 / #1c1917 (9.77:1). Ratios calculated from declared colors, not measured browser output or complete WCAG conformance. Global focus foundation and all other buttons/layout retained.
- `tests/accessibility-foundations.test.mjs`: retain A11Y-A01–A05; add source-level A06 account name, A07 Escape/focus wiring, A08 scoped action normal/hover text contrast in both themes. Static contract tests supplement, not replace, real keyboard and accessibility testing.
- No dependency, auth, schema, policy, telemetry, environment or deployment changes by installer.

### DEV/TEST configuration incident — distinct from historical P16-RPC-01
Operator supplied 401 RPC diagnostics on Home/category calls, including a private browser session with public routes failing. Independent operator command compared configured local publishable key with Dashboard TEST key without revealing either key: mismatch, local HTTP 401, Dashboard HTTP 200 on the same Home RPC. After operator correction of local .env.local, matching keys and both HTTP 200 were reported; operator confirmed recovery, subsequent route screenshots show restored content. Do not record credentials, infer key revocation or grant/SQL changes, invent private artifacts, or conflate this demonstrated configuration mismatch with the earlier build-time RPC observation. The recovery transcript and subsequent screenshots are operator-supplied chat evidence, not newly executed closure tests. The apply/closure scripts did not edit .env or run DB/auth requests.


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

B2 gate: retain existing development opt-in `COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED=1` and approved loopback 3000 origins. Separate runtime server-only `COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED=1` defaults off; requires production-mode build/runtime, exact TEST URL, modern publishable-key validation, DEV flag not 1, no named Vercel/Codespaces markers, strict 127.0.0.1:3100 Host and bounded forwarded-header agreement, no Forwarded header. Read-only async Next headers() contract checked against installed guide. Header checks are NOT proof of a trusted network or auth; R4 launcher verified actual listener address and owned process group. Existing admin layout/claims/profile checks, B2 service admin check, RPC SQL and original actions are unchanged. Keep configured application HTTPS origin protection unchanged. Neither global production enablement, nor authorization from headers, nor actual production migration is established.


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

Retain the server-only reader design. The existing app checks object read authorization, validates restricted reader identity/role, then performs bounded download/recheck; A/B demonstrates the sampled public path only. No source/policy/role changes authorized by documentary work. The V1.1 external probe verified chunked framing using HTTP client decoding, complete-body and signature checks with protected headers; no need to change application Content-Length or force a different transport. Listener verified independently of request headers. Continue treating privileged, cross-user and all other protected objects as separate tests. P17-AUD-04 retains historical uncertainty; P17-AUD-13 needs explicit release-scope disposition.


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

### Decision records

Keep default-off local B2 compiled TEST gate and restricted image reader security model without source change. No hosted activation until reviewed role/RPC/SQL parity and release go/no-go. Avoid repeating visual acceptance as security certification or claiming flags fixed production. Keep user-directed redesign deferral and explicit OPEN import contrast follow-up.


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
