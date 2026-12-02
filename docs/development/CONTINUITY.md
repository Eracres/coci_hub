# CociHub - Latest Continuity Record

Updated: 2026-12-02.

## Current state

Branch: feat/recipe-interactions
Environment: CociHub-TEST
Previous verified commit: 1ad12f8
Accumulated acceptance tests: 200/200

Phase A: consolidated.
Phase B: consolidated.
Phase C.1: consolidated (12/12).
Phase C.2: SQL and manual functional regression validated (21/21).
Migration: 20261202063820_reserve_comment_edit_image_uploads.sql

After successful build, push and local/remote hash comparison, the commit
containing this document is the new consolidated baseline. Verify with Git.

## Next action

Phase C.3 - Independent concurrent sessions and worker validation.

1. Read the current inventory, including consumed/expired edit reservations,
   guarded paths and the functional test comment with two images.
2. Test independent concurrent claims and stale tokens for both completion
   and failure, plus association/reservation versus cleanup admission.
3. Design and test worker pre-deletion eligibility and completion safeguards;
   no external deletion yet. Coordinate with C.1 and C.2 path protections.
4. Check late/in-flight upload behavior. Do not claim that historical signed
   tokens were exercised if no suitable pre-cutover token is available.
   Reconciliation of late-arriving objects must remain part of the design.
5. Record results; preserve existing fixtures and avoid broad resets.

## Safety boundary

The last pre-functional snapshot was 5 pending tasks, 13 guarded paths and
8 attached images/Storage metadata objects. The three functional checks
were subsequently marked passed by the owner; fresh counts are pending.
Do not delete the new test comment or its images.

No automatic physical cleanup is active. The minimum quarantine deadline
is 2026-12-02T08:48:03.792593Z, not evidence of revocation or completion of
in-flight uploads. Direct owner/admin deletion remains pending G/H.

Read the master prompt and all five development documents. Preserve the
historical test registry and distinguish verified results from proposals.

---

## Historical continuity records
<!-- Initialized: 2026-12-02T02:25:31.562005+00:00
Technical baseline: 5ccddc65d4772f5d7e7b3d27dcc05db13904efb8 -->

# CociHub - Continuity

## Start here

Read the master continuity prompt supplied by the project owner.

Then read:

1. MASTER_AUDIT.md
2. DEVELOPMENT_STATUS.md
3. TEST_REGISTRY.md
4. TECHNICAL_DECISIONS.md

These documents complement the prompt.
The latest verified repository and database evidence takes precedence
over stale snapshots.

## Current continuation point

Technical baseline: 5ccddc6
Branch: feat/recipe-interactions
Environment: CociHub-TEST

Phase A is consolidated.
Phase B is SQL validated.
Acceptance tests: 167/167.

Next after consolidation: Phase C - Reference and concurrency protection.

## Phase B implementation

Implemented functions:

- claim_comment_image_cleanup
- complete_comment_image_cleanup
- fail_comment_image_cleanup

Use exclusive expiring reservations and bounded retries.

Do not expose processing functions to ordinary users.
Do not activate physical cleanup before reference protection is ready.

## Preserve

- The five existing cleanup tasks.
- Existing image references.
- Current RLS and Storage access protections.
- Atomic publication and editing.
- Private moderation history.
- Notification worker functionality.

## Workflow

1. Inspect existing implementation and current state.
2. Design compatible changes.
3. Generate complete executable commands.
4. Create versioned SQL migrations from Codespaces.
5. Verify the linked TEST database and run dry-run.
6. Apply and verify migrations.
7. Execute acceptance and regression tests.
8. Validate build and Git diff.
9. Update living documentation.
10. Commit, push and verify matching hashes.

Terminal 1: development server.
Terminal 2: maintenance, migrations and Git.
Supabase SQL Editor: audits and controlled tests.

Stop on unexpected results.

## Handover rule

At the end of each consolidated phase, update these documents.

Record the latest technical baseline, test totals and next action.

A documentation-only commit may follow the technical baseline.
Do not attempt to embed a commit's own hash inside itself.

Do not repeat validated audits without a technical reason.
Do not invent missing historical audit entries.


## Latest handover

Validation date: 2026-12-02T03:10:09.541416+00:00

Phase B migration:
20261202022607_add_comment_image_cleanup_processing.sql

SQL tests: 18/18.
Post-test integrity: 10/10.
Accumulated registered tests: 167/167.

Phase B passed SQL validation.
Final build and Git consolidation are required.

When this document is committed together with the Phase B
migration, verify HEAD and the remote branch before treating
that commit as the new consolidated baseline.

The previous verified technical baseline remains 5ccddc6
until the new Git result is confirmed.

## Phase C - Next implementation

Inspect the installed definitions of:

- cocihub_private.is_comment_image_path
- cocihub_private.enqueue_removed_comment_images
- public.can_upload_recipe_comment_image
- public.set_recipe_comment_images
- public.reserve_recipe_comment_publication
- public.finalize_recipe_comment_publication
- public.update_recipe_comment_with_images

Design coordinated path-level protection for:

- Existing image references.
- Active publication reservations.
- Editing uploads.
- Previously issued signed upload URLs.
- Queued and completed cleanup paths.
- Concurrent association and reconciliation.

A simple check immediately before deletion is insufficient.

Do not enable physical deletion until these protections
and their runtime tests are complete.

<!-- PHASE-B-VALIDATED: 2026-12-02T03:10:09.541416+00:00 -->

<!-- PHASE-C1-VALIDATED: 2026-12-02T03:43:37.027204+00:00 -->

<!-- PHASE-C2-VALIDATED: 2026-12-02 -->
