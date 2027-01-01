<!-- Initialized: 2026-12-02T02:25:31.562005+00:00
Technical baseline: 5ccddc65d4772f5d7e7b3d27dcc05db13904efb8 -->

# CociHub - Test Registry

## Accumulated acceptance tests

| Baseline | Passed | Total |
|---|---:|---:|
| Historical registered baseline | 131 | 131 |
| Cleanup phase A | 18 | 18 |
| Cleanup phase B | 18 | 18 |
| Cleanup phase C.1 | 12 | 12 |
| Cleanup phase C.2 SQL | 18 | 18 |
| Cleanup phase C.2 functional | 3 | 3 |
| Cleanup phase C.3 concurrent rollback | 8 | 8 |
| Cleanup phase C.3 final | 10 | 10 |
| Cleanup phase D processor | 15 | 15 |
| Cleanup phase D identity security | 8 | 8 |
| Cleanup phase D real authentication | 3 | 3 |
| Cleanup phase E endpoint security | 14 | 14 |
| Cleanup phase E real HTTP | 2 | 2 |
| Cleanup phase F SQL reconciliation | 16 | 16 |
| Cleanup phase F real Storage integration | 2 | 2 |
| Cleanup phase G automated services | 10 | 10 |
| Cleanup phase G real image comment deletions | 2 | 2 |
| Cleanup phase G text-only deletion | 1 | 1 |
| Cleanup phase H.1 structural SQL | 10 | 10 |
| Cleanup phase H.1 negative API | 5 | 5 |
| Cleanup phase H.1 integrity | 1 | 1 |
| Cleanup phase H.2 structural SQL | 8 | 8 |
| Cleanup phase H.2 negative API | 3 | 3 |
| Cleanup phase H.2 integrity | 1 | 1 |
| Cleanup phase I.1 | 4 | 4 |
| Cleanup phase I.2 | 11 | 11 |
| Cleanup phase I.3 | 5 | 5 |
| Cleanup phase I.4 | 10 | 10 |
| Cleanup phase I.5 | 7 | 7 |
| Cleanup phase I.6 validated subset | 3 | 3 |
| Phase I.6.1 real replacement checks | 10 | 10 |
| Phase I.6.1 automated editor checks | 9 | 9 |
| Phase I.6.1 SQL security and atomicity | 10 | 10 |
| Phase I.6.3 final comment deletion | 10 | 10 |
| Phase I.6.4 deterministic timestamp regression | 4 | 4 |
| Phase I.7.1 automatic authorization SQL | 10 | 10 |
| Phase I.7.2 reconciliation scheduler SQL | 8 | 8 |
| Phase I.7.3-I.7.4 real integration | 10 | 10 |
| Audit 08 - PZPUB atomic publication | 15 | 15 |
| Recipe author attribution SQL | 15 | 15 |
| Recipe author attribution automated | 10 | 10 |
| Audit 12 SQL acceptance | 44 | 44 |
| Audit 12 independent concurrency | 8 | 8 |
| Audit 12 real Storage integration | 8 | 8 |
| Audit 12 automated application | 10 | 10 |
| Audit 12 credited browser acceptance | 2 | 2 |
| Audit 13 SQL acceptance | 10 | 10 |
| Audit 13 automated application | 10 | 10 |
| Audit 14 early credited subtotal | 152 | 152 |
| Audit 14 recovered VUI acceptance | 5 | 5 |
| Audit 14 moderation SQL | 12 | 12 |
| Audit 14 restricted worker SQL | 14 | 14 |
| Audit 14 TypeScript processor | 20 | 20 |
| Audit 14 connection contract | 8 | 8 |
| Audit 14 endpoint and real HTTP | 17 | 17 |
| Audit 14 scheduler SQL and application | 12 | 12 |
| Audit 14 legacy retirement | 10 | 10 |
| Audit 14 integrated activation | 18 | 18 |
| Audit 14 catalog integrity | 12 | 12 |
| Total | 842 | 842 |

The historical total is carried forward from the previous audit.
Its complete individual registry has not yet been recovered.

Do not sum overlapping historical subtotals.

## CLN-A - Cleanup queue extension

| ID | Test | Result |
|---|---|---|
| CLN-A01 | Expected queue columns | PASS |
| CLN-A02 | Existing task count preserved | PASS |
| CLN-A03 | Initial pending state | PASS |
| CLN-A04 | Initial attempt counters | PASS |
| CLN-A05 | Initial processing schedule | PASS |
| CLN-A06 | Reject unknown status | PASS |
| CLN-A07 | Reject negative attempt count | PASS |
| CLN-A08 | Reject processing without token | PASS |
| CLN-A09 | Reject processing without expiration | PASS |
| CLN-A10 | Reject processing without attempts | PASS |
| CLN-A11 | Reject lease outside processing | PASS |
| CLN-A12 | Reject completion without date | PASS |
| CLN-A13 | Reject completion before registration | PASS |
| CLN-A14 | Reject invalid error code | PASS |
| CLN-A15 | Reject failed task without error | PASS |
| CLN-A16 | Transactional cleanup trigger | PASS |
| CLN-A17 | RLS and effective table privileges | PASS |
| CLN-A18 | Storage reference integrity | PASS |

Result: 18/18.

Evidence:
COCIHUB - CLEANUP PHASE A V2.

The PZ002 exception was intentional.
It returned the JSON report and rolled back the test transaction.

Post-test inventory: 9/9 indicators correct.

Technical baseline: 5ccddc6.

## Counting rules

- Count unique acceptance tests only.
- Do not count repeated successful executions twice.
- Do not count structural inspections as runtime tests.
- Keep build and Git checks separate.
- Distinguish Storage metadata from real binary verification.
- Never record unexecuted tests as passed.


## CLN-B - Cleanup processing functions

| ID | Test | Result |
|---|---|---|
| CLN-B01 | No eligible task | PASS |
| CLN-B02 | Valid task claim | PASS |
| CLN-B03 | Attempt count increment | PASS |
| CLN-B04 | Lease duration | PASS |
| CLN-B05 | Active lease cannot be reclaimed | PASS |
| CLN-B06 | Incorrect token rejected | PASS |
| CLN-B07 | First retry schedule | PASS |
| CLN-B08 | Retry availability respected | PASS |
| CLN-B09 | Second retry schedule | PASS |
| CLN-B10 | Third retry schedule | PASS |
| CLN-B11 | Fourth retry schedule | PASS |
| CLN-B12 | Attempt limit enforced | PASS |
| CLN-B13 | Expired lease recovered | PASS |
| CLN-B14 | Previous completion token rejected | PASS |
| CLN-B15 | Completion preserves path | PASS |
| CLN-B16 | Non-retryable failure | PASS |
| CLN-B17 | Expired exhausted lease recovered | PASS |
| CLN-B18 | Effective execution privileges | PASS |

Result: 18/18.

Evidence:
COCIHUB - CLEANUP PHASE B.

PZ002 intentional rollback confirmed.

Retry delays verified:
1 minute, 5 minutes, 15 minutes, 60 minutes.

Post-test integrity: 10/10 indicators correct.

Accumulated registered acceptance tests: 167/167.

Migration: 20261202022607_add_comment_image_cleanup_processing.sql

Limitations:

- Sequential SQL execution is not a real concurrency test.
- Completion was simulated without physical Storage deletion.
- Storage integrity checks cover metadata and references.
- Independent SDK authorization tests remain pending.

<!-- PHASE-B-VALIDATED: 2026-12-02T03:10:09.541416+00:00 -->


## CLN-C01 to CLN-C12 - Phase C.1

| ID | Test | Result |
|---|---|---|
| CLN-C01 | Guard RLS and effective privileges | PASS |
| CLN-C02 | Existing path coverage | PASS |
| CLN-C03 | Reject cleanup of attached image | PASS |
| CLN-C04 | Protect active publication reservation | PASS |
| CLN-C05 | Accept expired publication reservation for cleanup | PASS |
| CLN-C06 | Reject reactivation of retired reservation | PASS |
| CLN-C07 | Reject pending path association | PASS |
| CLN-C08 | Reject processing path association | PASS |
| CLN-C09 | Reject completed path association | PASS |
| CLN-C10 | Reject failed path association | PASS |
| CLN-C11 | Existing enqueue trigger compatibility | PASS |
| CLN-C12 | Original inventory integrity | PASS |

Result: 12/12.

Evidence: COCIHUB - CLEANUP PHASE C.1.

PZ002 intentional rollback confirmed.

Migration: 20261202034016_add_comment_image_path_guards.sql

Accumulated registered acceptance tests: 179/179.

Limitations:

- Sequential SQL tests only.
- Concurrent independent sessions remain pending.
- No physical Storage deletion tested.
- Storage integrity refers to metadata and references.

<!-- PHASE-C1-VALIDATED: 2026-12-02T03:43:37.027204+00:00 -->

## CLN-C13 to CLN-C33 - Phase C.2

| ID | Test | Result |
|---|---|---|
| CLN-C13 | Reject reservation without authentication | PASS |
| CLN-C14 | Reject reservation by another user | PASS |
| CLN-C15 | Reject invalid extension | PASS |
| CLN-C16 | Generate valid edit reservation | PASS |
| CLN-C17 | Authorize exact reserved upload (SQL predicate) | PASS |
| CLN-C18 | Reject upload by another user (SQL predicate) | PASS |
| CLN-C19 | Reject upload without reservation (SQL predicate) | PASS |
| CLN-C20 | Protect active edit reservation from queue admission | PASS |
| CLN-C21 | Reject expired reservation upload and attachment | PASS |
| CLN-C22 | Protect expired and retired path | PASS |
| CLN-C23 | Reject attachment without reservation | PASS |
| CLN-C24 | Consume valid reservation transactionally (trigger) | PASS |
| CLN-C25 | Block upload after consumption and preserve enqueue trigger | PASS |
| CLN-C26 | Preserve publication reservation authorization | PASS |
| CLN-C27 | RLS and effective privileges | PASS |
| CLN-C28 | Storage policy and minimum cutover deadline | PASS |
| CLN-C29 | Limit active edit reservations | PASS |
| CLN-C30 | Preserve original inventory | PASS |
| CLN-C31 | Publish comment with one image (manual) | PASS |
| CLN-C32 | Edit comment and add a second image (manual) | PASS |
| CLN-C33 | Edit text while preserving both images (manual) | PASS |

Evidence: COCIHUB - CLEANUP PHASE C.2, PZ002 intentional rollback,
18/18 SQL results; post-rollback audit_cleanup_phase_c2; and the project
owner's three checked functional tests.

SQL: 18/18. Manual functional regression: 3/3. Total: 21/21.
Accumulated: 200/200. Migration: 20261202063820_reserve_comment_edit_image_uploads.sql.

SQL predicate and trigger tests do not establish independent SDK denial,
real concurrency, old signed-token rejection or binary deletion safety.
Post-functional inventory still requires a fresh read-only check.

<!-- PHASE-C2-VALIDATED: 2026-12-02 -->

## CLN-C34 to CLN-C51 - Phase C.3

| ID | Test | Result |
|---|---|---|
| CLN-C34 | Independent concurrent task claims | PASS |
| CLN-C35 | Reject foreign reservation token | PASS |
| CLN-C36 | Concurrent detachment versus cleanup admission | PASS |
| CLN-C37 | Publication reservation contention and rollback | PASS |
| CLN-C38 | Edit reservation contention and rollback | PASS |
| CLN-C39 | Association contention and rollback | PASS |
| CLN-C40 | Cleanup contention versus publication reservation | PASS |
| CLN-C41 | Seven-relation rollback integrity | PASS |
| CLN-C42 | Authorize current valid cleanup reservation | PASS |
| CLN-C43 | Reject incorrect authorization token | PASS |
| CLN-C44 | Reject expired authorization token | PASS |
| CLN-C45 | Enforce legacy upload quarantine | PASS |
| CLN-C46 | Complete absent metadata object and retain path | PASS |
| CLN-C47 | Effective execution privileges | PASS |
| CLN-C48 | Committed queue admission rejects concurrent reservation | PASS |
| CLN-C49 | Committed publication reservation rejects cleanup admission | PASS |
| CLN-C50 | Committed edit reservation rejects cleanup admission | PASS |
| CLN-C51 | Seven-relation integrity after fixture cleanup | PASS |

Evidence:
- COCIHUB C.3 CONCURRENCY: 8/8.
- COCIHUB C.3 FINAL: 10/10.
- Three independent PostgreSQL sessions.
- Observed blockers confirmed.
- Post-commit SQLSTATE results: PZC01, PZC03, PZC04.
- Identical row digests across seven relations.

Migration: 20261202224939_authorize_comment_image_cleanup.sql

Total: 18/18.
Accumulated registered acceptance tests: 218/218.

Limitations:
- No physical Storage deletion performed.
- Metadata absence does not prove binary deletion.
- Old signed tokens and late uploads require integrated testing.
- Completion rejection with an existing Storage object remains pending.

<!-- PHASE-C3-VALIDATED: 2026-12-02 -->

## CLN-D01 to CLN-D26 - Phase D

| ID | Test | Result |
|---|---|---|
| CLN-D01 | Empty queue | PASS |
| CLN-D02 | Successful processing order | PASS |
| CLN-D03 | Empty Storage response requires SQL completion | PASS |
| CLN-D04 | Malformed claim rejected | PASS |
| CLN-D05 | Invalid or foreign path rejected | PASS |
| CLN-D06 | Insufficient lease duration | PASS |
| CLN-D07 | Authorization denied | PASS |
| CLN-D08 | Authorization unavailable | PASS |
| CLN-D09 | Lease rechecked after authorization | PASS |
| CLN-D10 | Uncertain Storage result retries | PASS |
| CLN-D11 | Unexpected Storage response | PASS |
| CLN-D12 | Uncertain completion preserves state | PASS |
| CLN-D13 | Failure RPC unavailable | PASS |
| CLN-D14 | Terminal failure reported | PASS |
| CLN-D15 | Claim RPC unavailable | PASS |
| CLN-D16 | Restrictive worker role attributes | PASS |
| CLN-D17 | Role membership and isolation | PASS |
| CLN-D18 | Effective worker and original RPC permissions | PASS |
| CLN-D19 | No direct access to audited tables | PASS |
| CLN-D20 | No unexpected privileged RPC execution | PASS |
| CLN-D21 | Ordinary user claims preserved | PASS |
| CLN-D22 | Image reader hook compatibility | PASS |
| CLN-D23 | Identity RLS and processing release constraint | PASS |
| CLN-D24 | Real technical authentication and JWT identity | PASS |
| CLN-D25 | All four processing RPCs blocked | PASS |
| CLN-D26 | Original RPC and anonymous wrapper access denied | PASS |

Evidence:
- Node processor tests: 15/15.
- COCIHUB - PHASE D IDENTITY SECURITY: 8/8.
- COCIHUB - PHASE D REAL AUTH: 3/3.
- All four processing RPCs blocked as expected.
- Unexpected table access: empty.
- Unexpected security-definer RPC access: empty.
- SQL security audit inventory: 5 queue tasks and
  10 community Storage metadata objects.

Total: 26/26.
Accumulated acceptance tests: 244/244.

Limitations:
- Processor tests use simulated dependencies.
- Real Auth tests use a standalone Supabase SDK client.
- The production client factory has not been exercised
  with processing enabled.
- Physical Storage deletion has not been tested.
- Late upload reconciliation remains pending.

<!-- PHASE-D-VALIDATED: 2026-12-03 -->

## CLN-E01 to CLN-E16 - Phase E

| ID | Test | Result |
|---|---|---|
| CLN-E01 | Non-POST methods rejected | PASS |
| CLN-E02 | Application cutover lock prevents activation | PASS |
| CLN-E03 | Explicit activation required | PASS |
| CLN-E04 | Missing secret rejected | PASS |
| CLN-E05 | Invalid secret rejected | PASS |
| CLN-E06 | Missing authorization rejected | PASS |
| CLN-E07 | Incorrect secret rejected | PASS |
| CLN-E08 | Malformed authorization rejected | PASS |
| CLN-E09 | One trusted invocation without caller arguments | PASS |
| CLN-E10 | Completion hides internal evidence | PASS |
| CLN-E11 | Recorded failures return controlled status | PASS |
| CLN-E12 | Uncertain results are not success | PASS |
| CLN-E13 | Exceptions never expose secrets | PASS |
| CLN-E14 | Unexpected processor status rejected | PASS |
| CLN-E15 | Real HTTP GET rejected with 405 | PASS |
| CLN-E16 | Real HTTP POST blocked with 404 | PASS |

Evidence:
- Endpoint unit tests: 14/14.
- Real HTTP endpoint tests: 2/2.
- Notification endpoint regression: 13/13.
- Production build and TypeScript validation passed.
- GET: 405, method_not_allowed.
- POST: 404, disabled.

Total Phase E: 16/16.
Accumulated acceptance tests: 260/260.

Repeated regression tests are excluded from the total.

Limitations:
- Authorized processing is tested with mocked dependencies.
- Real HTTP tests verify the disabled endpoint.
- Enabled runtime processing remains untested.
- No physical Storage deletion has been performed.
- Node module-type warnings are non-fatal.

<!-- PHASE-E-VALIDATED: 2026-12-03 -->

## CLN-F01 to CLN-F18 - Phase F

| ID | Test | Result |
|---|---|---|
| CLN-F01 | Invalid reconciliation parameters rejected | PASS |
| CLN-F02 | Attached image protection | PASS |
| CLN-F03 | Active publication reservation protection | PASS |
| CLN-F04 | Active edit reservation protection | PASS |
| CLN-F05 | Recent upload grace period | PASS |
| CLN-F06 | Recently expired reservation grace | PASS |
| CLN-F07 | Invalid paths and ownership mismatches | PASS |
| CLN-F08 | Legacy upload quarantine | PASS |
| CLN-F09 | Bounded keyset pagination | PASS |
| CLN-F10 | Dry-run and orphan queue admission | PASS |
| CLN-F11 | Idempotent reconciliation | PASS |
| CLN-F12 | Completion rejected with existing Storage metadata | PASS |
| CLN-F13 | Reopening completed tasks with history | PASS |
| CLN-F14 | Terminal failures preserved | PASS |
| CLN-F15 | Restricted permissions and bucket scope | PASS |
| CLN-F16 | Eight identical relation digests after rollback | PASS |
| CLN-F17 | Real Storage upload without publication | PASS |
| CLN-F18 | Active reservation protects actual uploaded object | PASS |

Evidence:
- SQL tests: 16/16.
- Intentional PZ002 rollback diagnostic.
- All SQL results true.
- Eight identical relation digests.
- Real authenticated Storage upload confirmed.
- Two reserved paths, one uploaded object.
- Publication deliberately not finalized.
- Active publication classification confirmed.
- No physical deletions.

Total Phase F: 18/18.
Accumulated acceptance tests: 278/278.

Limitations:
- Reopening was tested using transactional fixtures.
- Actual late upload behavior remains untested.
- Real post-expiration queue admission remains pending.
- Physical deletion and automatic execution remain disabled.

<!-- PHASE-F-VALIDATED: 2026-12-03 -->

## CLN-G01 to CLN-G13 - Phase G

| ID | Test | Result |
|---|---|---|
| CLN-G01 | Author deletion uses only SQL RPC | PASS |
| CLN-G02 | Author RPC error is preserved | PASS |
| CLN-G03 | Administrator deletion uses only SQL RPC | PASS |
| CLN-G04 | Administrator RPC error is preserved | PASS |
| CLN-G05 | Author action reports successful deletion | PASS |
| CLN-G06 | Author action reports authorization rejection | PASS |
| CLN-G07 | Administrator action preserves route revalidation | PASS |
| CLN-G08 | Administrator rejection does not revalidate | PASS |
| CLN-G09 | Obsolete direct removal interfaces are absent | PASS |
| CLN-G10 | Hide and restore regression | PASS |
| CLN-G11 | Real author deletion queues image and preserves metadata | PASS |
| CLN-G12 | Real administrator deletion queues image and preserves metadata | PASS |
| CLN-G13 | Text-only deletion leaves cleanup queue unchanged | PASS |

Evidence:
- Automated tests: 10 passed, 0 failed.
- Actual image-bearing deletions: 2/2.
- Both detached image paths queued and metadata retained.
- CLN-G13: PZ002, passed true, rollback verified.
- CLN-G13 queue count: 7 before and 7 after.
- TypeScript and production build operator-confirmed.

Total Phase G: 13/13.
Accumulated acceptance tests: 291/291.

Limitations:
- Automated tests use mocked dependencies.
- Storage metadata is not independent binary verification.
- CLN-G13 is an authenticated SQL test, not browser E2E.
- Direct Storage deletion permissions remain until H.

<!-- PHASE-G-VALIDATED: 2026-12-03 -->

## CLN-H01 to CLN-H28 - Phase H

| ID | Test | Result |
|---|---|---|
| CLN-H01 | Private community image bucket | PASS |
| CLN-H02 | Storage RLS enabled | PASS |
| CLN-H03 | Ordinary operations restricted to upload | PASS |
| CLN-H04 | Four restrictive protection policies installed | PASS |
| CLN-H05 | Relevant roles cannot bypass RLS | PASS |
| CLN-H06 | Worker has no initial Storage mutation privileges | PASS |
| CLN-H07 | Global processing lock remains installed | PASS |
| CLN-H08 | Detached Phase G fixtures preserved | PASS |
| CLN-H09 | Attached image metadata integrity | PASS |
| CLN-H10 | No attached image queued | PASS |
| CLN-H11 | Owner direct deletion blocked | PASS (operator-confirmed) |
| CLN-H12 | Foreign image deletion blocked | PASS (operator-confirmed) |
| CLN-H13 | Administrator direct deletion blocked | PASS (operator-confirmed) |
| CLN-H14 | Anonymous deletion blocked | PASS (operator-confirmed) |
| CLN-H15 | Worker deletion blocked before Storage grants | PASS (operator-confirmed) |
| CLN-H16 | Post-request original object identifiers preserved | PASS |
| CLN-H17 | Legacy deletion policies removed | PASS |
| CLN-H18 | Restricted worker SELECT and DELETE policies | PASS |
| CLN-H19 | Independent worker authorization guard | PASS |
| CLN-H20 | Minimal worker Storage privileges | PASS |
| CLN-H21 | Private temporary authorization table | PASS |
| CLN-H22 | Authorization predicate ACL | PASS |
| CLN-H23 | No permits issued and processing locked | PASS |
| CLN-H24 | Attached image metadata integrity after H.2 | PASS |
| CLN-H25 | All four worker processing RPCs remain blocked | PASS (operator-confirmed) |
| CLN-H26 | Worker deletion without authorization blocked | PASS (operator-confirmed) |
| CLN-H27 | Worker download blocked | PASS (operator-confirmed) |
| CLN-H28 | Exact fixture paths and object identifiers preserved | PASS |

Evidence:
- H01-H10: SQL results supplied, all true.
- H11-H15: operator-confirmed API results.
- H16: two original Storage identifiers preserved.
- H17-H24: SQL results supplied, all true.
- H25-H27: operator-confirmed API results.
- H28: exact fixture paths and identifiers preserved.

Total Phase H: 28/28.
Accumulated acceptance tests: 319/319.

Limitations:
- Eight API results are operator-confirmed rather than
  independently inspected terminal logs.
- Structural checks do not prove positive authorization.
- Metadata preservation does not independently prove
  physical binary existence.
- Processing remains globally disabled.
- Positive deletion and concurrent HTTP operations
  remain pending final integrated validation.

<!-- PHASE-H-VALIDATED: 2026-12-03 -->

## Phase I - Intermediate acceptance record

| Tests | Scope | Result |
|---|---|---|
| CLN-I01-I04 | Real reconciliation | PASS 4/4 |
| CLN-I05-I15 | Authorization and rollback | PASS 11/11 |
| CLN-I16-I20 | Scoped release installation | PASS 5/5 |
| CLN-I21-I24 | First real processor execution | PASS 4/4 |
| CLN-I25-I30 | Remaining seven tasks and Storage verification | PASS 6/6 |
| CLN-I31-I37 | Concurrency, retry and release expiration | PASS 7/7 |
| CLN-I38 | Publication with image | PASS - diagnostic evidence |
| CLN-I39 | Protected image delivery | Operator-confirmed; individual HTTP evidence not recorded |
| CLN-I40 | Individual image replacement | Validated by I.6.1 replacement checks; no duplicate credit |
| CLN-I41 | Comment deletion and queue registration | Incomplete: fixture remains |
| CLN-I42 | Final regression integrity | Pending |
| CLN-I43 | Recipe and profile image regression | Pending confirmation |
| CLN-I44 | Automated regression suite | PASS - operator-confirmed |
| CLN-I45 | TypeScript and production build | PASS - operator-confirmed |

I.6 diagnostic:
The original exact-text lookup returned no fixture
because the comment body had changed.

The diagnostic recovered the actual comment and
both correctly associated Storage objects.

I38 is credited from this subsequent evidence.
Individual image removal has not been validated.

Total new validated acceptance tests: 40.
Accumulated acceptance tests: 359/359.
Historical regression tests are not counted twice.

Outstanding:
- Five planned I.6 acceptance tests.
- Final automation and release design.
- Legacy signed URLs and in-flight upload evaluation.

<!-- PHASE-I-CHECKPOINT: 2026-12-03 -->

## Phase I.6.1 - Real image replacement

Evidence: COCIHUB - FULL CAPACITY REPLACEMENT.

| Check | Result |
|---|---|
| comment_preserved | PASS |
| exactly_one_removed | PASS |
| exactly_two_retained | PASS |
| exactly_one_added | PASS |
| removed_path_queued | PASS |
| removed_object_preserved | PASS |
| replacement_reservation_consumed | PASS |
| queue_references_safe | PASS |
| inventory_valid | PASS |
| worker_locked | PASS |

Result: 10/10.
Real application operation followed by SQL verification.

## Phase I.6.1 - Automated editor checks

File: tests/comment-image-edit.test.mjs

| ID | Check | Result |
|---|---|---|
| EDIT-A01 | Atomic individual removal | PASS |
| EDIT-A02 | Remove all images | PASS |
| EDIT-A03 | Full-capacity replacement | PASS |
| EDIT-A04 | Reject fourth image | PASS |
| EDIT-A05 | Reject invalid or duplicate selections | PASS |
| EDIT-A06 | Stale snapshot conflict | PASS |
| EDIT-A07 | RPC errors and authorization rejection | PASS |
| EDIT-A08 | Invalid body rejection | PASS |
| EDIT-A09 | Controlled cleanup architecture | PASS |

Result: 9/9.
Node TAP output: 9 passed, 0 failed.

A01-A08 use actual application modules with mocked
Supabase dependencies.
A09 is a static architectural check, not a runtime test.

## Phase I.6.1 - SQL acceptance

Evidence: COCIHUB - FINAL IMAGE EDIT SQL VALIDATION.

| ID | Check | Result |
|---|---|---|
| EDIT-S01 | RPC permissions | PASS |
| EDIT-S02 | Stale text and image snapshot | PASS |
| EDIT-S03 | Invalid or duplicate removals | PASS |
| EDIT-S04 | Foreign user rejection | PASS |
| EDIT-S05 | Atomic rollback | PASS |
| EDIT-S06 | Full-capacity reservation | PASS |
| EDIT-S07 | Individual removal | PASS |
| EDIT-S08 | Cleanup queue registration | PASS |
| EDIT-S09 | Remove all remaining images | PASS |
| EDIT-S10 | Storage metadata integrity | PASS |

Result: 10/10.
SQLSTATE: PZ002.
Rollback: INTENTIONAL.
Storage metadata preserved: true.

SQL tests simulate authenticated identities.
They do not replace actual API authorization tests.

## Phase I.6.3 - Incomplete deletion regression

Evidence: COCIHUB - FINAL COMMENT DELETION.

| ID | Result |
|---|---|
| EDIT-D01 | FAIL |
| EDIT-D02 | FAIL |
| EDIT-D03 | FAIL |
| EDIT-D04 | FAIL |
| EDIT-D05 | PASS |
| EDIT-D06 | PASS |
| EDIT-D07 | PASS |
| EDIT-D08 | PASS |
| EDIT-D09 | PASS |
| EDIT-D10 | PASS |

Result: 6/10.

The fixture remains present. The intended deletion
has not been observed. Root cause pending diagnosis.

No D-series checks are credited yet.

## Current accumulated registry

Previous checkpoint: 359/359.
Real replacement checks: +10.
Automated editor checks: +9.
SQL acceptance checks: +10.

Current accepted checkpoint total: 388/388.

This is the registered accepted-check count, including
the existing historical accounting and mixed test types.
It is not a claim that every planned regression passed.

Do not count the repeated G regression suite again.

<!-- PHASE-I61-CHECKPOINT: 2026-12-04 -->


## Phase I.6.3 - Accepted deletion regression

Evidence: COCIHUB - FINAL COMMENT DELETION.
EDIT-D01 through EDIT-D10: PASS 10/10.

The previous 6/10 attempt is historical and not credited.
The final successful battery is counted once.

## Phase I.6.4 - Deterministic timestamp regression

| ID | Check | Result |
|---|---|---|
| DATE-R01 | Runtime timezone independence | PASS |
| DATE-R02 | Madrid winter time | PASS |
| DATE-R03 | Madrid summer time | PASS |
| DATE-R04 | Invalid date handling | PASS |

Browser hydration regression: operator-confirmed.
Three remaining comment authors had no configured avatar.

## Phase I.7.1 - Automatic authorization

Evidence: COCIHUB - AUTOMATIC CLEANUP AUTHORIZATION.
Migration: 20261204072944_automate_scoped_comment_cleanup_claims.sql

| ID | Check | Result |
|---|---|---|
| AUTO-S01 | Disabled default | PASS |
| AUTO-S02 | Effective privileges | PASS |
| AUTO-S03 | Automatic scoped claim | PASS |
| AUTO-S04 | Session isolation | PASS |
| AUTO-S05 | Exclusive claim | PASS |
| AUTO-S06 | Successful release closure | PASS |
| AUTO-S07 | Exact Storage authorization | PASS |
| AUTO-S08 | Premature completion rejection | PASS |
| AUTO-S09 | Retry and expiry recovery | PASS |
| AUTO-S10 | Storage integrity | PASS |

Result: 10/10.
SQLSTATE: PZ002.
Intentional rollback and post-test disabled state confirmed.
These SQL tests use simulated JWT claims.

## Phase I.7.2 - Reconciliation scheduler

Evidence: COCIHUB - RECONCILIATION SCHEDULER.
Migration: 20261204074728_schedule_comment_image_reconciliation.sql

| ID | Check | Result |
|---|---|---|
| SCHED-S01 | Extension installed | PASS |
| SCHED-S02 | Inactive job registration | PASS |
| SCHED-S03 | Disabled default | PASS |
| SCHED-S04 | Effective privileges | PASS |
| SCHED-S05 | Runner execution | PASS |
| SCHED-S06 | Repeated execution | PASS |
| SCHED-S07 | Queue and Storage preservation | PASS |
| SCHED-S08 | Disabled runner | PASS |

Result: 8/8.
SQLSTATE: PZ002.
Intentional rollback confirmed.

## Phase I.7.3-I.7.4 - Real integration

Evidence: COCIHUB - I7 REAL INTEGRATION.

| ID | Check | Result |
|---|---|---|
| REAL-01 | Actual Cron execution | PASS |
| REAL-02 | Reconciliation inventory preserved | PASS |
| REAL-03 | Seventeen existing images downloaded | PASS |
| REAL-04 | Exclusive concurrent claim | PASS |
| REAL-05 | Real session isolation | PASS |
| REAL-06 | Seven Storage deletions | PASS |
| REAL-07 | Seven images independently unavailable | PASS |
| REAL-08 | Ten original SHA-256 hashes preserved | PASS |
| REAL-09 | Empty queue returns idle | PASS |
| REAL-10 | Final integrity and shutdown | PASS |

Result: 10/10.

The real test reused the production TypeScript client,
repository and processor through a CLI integration harness.
The internal HTTP endpoint was not released.

Final automated regression suite: PASS.
TypeScript: PASS.
Production build: PASS.
No duplicate acceptance credit.

Accumulated accepted checks: 430/430.

This mixed historical registry is not a claim that every
possible or planned security scenario has been tested.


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

| ID | Acceptance criterion | Expected and observed | Result |
|---|---|---|---|
| PZPUB-01 | Valid reservation with three canonical paths | Valid | PASS |
| PZPUB-02 | No public comment before finalization | True | PASS |
| PZPUB-03 | Reserved upload paths authorized | True | PASS |
| PZPUB-04 | Unreserved upload path blocked | Denied | PASS |
| PZPUB-05 | Missing Storage objects block publication | 22023 | PASS |
| PZPUB-06 | Blank comment body rejected | 22023 | PASS |
| PZPUB-07 | Unsupported extension rejected | 22023 | PASS |
| PZPUB-08 | Four images rejected | 22023 | PASS |
| PZPUB-09 | Empty image reservation rejected | 22023 | PASS |
| PZPUB-10 | Draft recipe reservation blocked | P0002 | PASS |
| PZPUB-11 | Foreign user upload blocked | Denied | PASS |
| PZPUB-12 | Foreign finalization blocked | 42501 | PASS |
| PZPUB-13 | Expired upload blocked | Denied | PASS |
| PZPUB-14 | Expired finalization blocked | 22023 | PASS |
| PZPUB-15 | Private reservation permissions protected | Protected | PASS |


### Observed TEST inventory

- Comments: 5.
- Attached photographs: 10.
- Storage objects: 10.
- Pending cleanup tasks: 0.
- Completed cleanup tasks: 16.
- Temporary Storage permits: 0.

The SQL battery used authenticated PostgreSQL role
switching and simulated JWT claims.

The seven relation integrity checks are supporting
evidence, not additional acceptance-test credits.

No direct Storage modifications were performed.
No repeated functional or cleanup tests are counted.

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

| ID | Acceptance criterion | Result |
|---|---|---|
| AUTHOR-01 | Function security and ACL | PASS |
| AUTHOR-02 | Anonymous public attribution | PASS |
| AUTHOR-03 | Unpublished recipes blocked | PASS |
| AUTHOR-04 | Unknown and null recipe identifiers | PASS |
| AUTHOR-05 | Direct anonymous profile access blocked | PASS |
| AUTHOR-06 | Authenticated foreign user | PASS |
| AUTHOR-07 | Owner receives same public contract | PASS |
| AUTHOR-08 | Display name priority | PASS |
| AUTHOR-09 | Username fallback | PASS |
| AUTHOR-10 | Default display name | PASS |
| AUTHOR-11 | External avatar fallback | PASS |
| AUTHOR-12 | Foreign avatar path blocked | PASS |
| AUTHOR-13 | Missing local avatar fallback | PASS |
| AUTHOR-14 | Null avatar fallback | PASS |
| AUTHOR-15 | Post-rollback integrity | PASS |
| AUTHOR-A01 | Exact RPC and public avatar delivery | PASS |
| AUTHOR-A02 | Missing avatar does not access Storage | PASS |
| AUTHOR-A03 | Invalid avatar paths rejected | PASS |
| AUTHOR-A04 | Empty or malformed author results | PASS |
| AUTHOR-A05 | RPC and connection errors fail safely | PASS |
| AUTHOR-A06 | Default name and minimal public result | PASS |
| AUTHOR-A07 | Initials and author label render correctly | PASS |
| AUTHOR-A08 | Local avatar renders correctly | PASS |
| AUTHOR-A09 | Attribution precedes unchanged ratings | PASS |
| AUTHOR-A10 | Ratings remain available without attribution | PASS |
| AUTHOR-V01 | Correct recipe author name | Individual confirmation pending |
| AUTHOR-V02 | Avatar displayed | Individual confirmation pending |
| AUTHOR-V03 | Placement before ratings | Individual confirmation pending |
| AUTHOR-V04 | Anonymous visibility | Individual confirmation pending |
| AUTHOR-V05 | Mobile layout | Individual confirmation pending |
| AUTHOR-V06 | Ratings, comments and main image preserved | Individual confirmation pending |
| AUTHOR-V07 | Failed avatar load falls back to initials | Individual confirmation pending |

The complete Node regression suite includes the ten new author tests. Only the ten new tests receive credit.

<!-- AUTHOR-ATTRIBUTION-CONSOLIDATION: 2026-12-04 -->

## Audit 12 - Acceptance register

| Test identifiers | Evidence | Passed |
|---|---|---:|
| RAT-S01 to RAT-S24 | SQL rating security and integrity | 24/24 |
| QTA-R01 to QTA-R07 | SQL rating quotas | 7/7 |
| QTA-C01 to QTA-C12 | SQL comment quotas | 12/12 |
| QTA-I01 | SQL integrity | 1/1 |
| QTA-CON01 to QTA-CON08 | Real concurrency | 8/8 |
| QTA-IMG01 to QTA-IMG08 | Real Storage integration | 8/8 |
| QTA-A01 to QTA-A10 | Application acceptance | 10/10 |
| QTA-V03 | Operator-confirmed self-rating rejection | 1/1 |
| QTA-V04 | Operator-confirmed visual integrity | 1/1 |

New credited checks: 72.
Accumulated registered checks: 542/542.

### Automated application checks

| ID | Criterion | Result |
|---|---|---|
| QTA-A01 | Rating quota message | PASS |
| QTA-A02 | Self-rating message | PASS |
| QTA-A03 | Existing rating errors | PASS |
| QTA-A04 | Rating creation and withdrawal contracts | PASS |
| QTA-A05 | Text publication quota | PASS |
| QTA-A06 | Photo publication quota | PASS |
| QTA-A07 | Independent publication reservation limit | PASS |
| QTA-A08 | Independent image editing reservation limit | PASS |
| QTA-A09 | Unknown publication error handling | PASS |
| QTA-A10 | Frontend message source verification | PASS |

### Uncredited browser checks

| ID | Criterion | Result |
|---|---|---|
| QTA-V01 | Exhausted rating quota | DEFERRED |
| QTA-V02 | Exhausted text publication quota | DEFERRED |
| Not assigned | Exhausted photo publication quota | DEFERRED |

Deferred checks are excluded from the credited total.
QTA-A10 is a source assertion, not a browser execution.

Application validation report:
- 10/10 targeted tests.
- 230/230 full regression.
- Zero failures, omissions or cancellations.
- Build and TypeScript passed.
- Five expected implementation files preserved.

SQL rollback and concurrency cleanup preserved
the original audited relations.

Real Storage integration cleanup passed.
The two completed test tombstones remain intentionally.

<!-- AUDIT-12-CONSOLIDATION: 2026-12-05 -->

## Audit 13 - Pagination acceptance

| ID | Criterion | Result |
|---|---|---|
| PAG-S01 | Function security, permissions and index | PASS |
| PAG-S02 | Initial page and global visible count | PASS |
| PAG-S03 | Legacy RPC bounded consistently | PASS |
| PAG-S04 | Complete traversal and deterministic ordering | PASS |
| PAG-S05 | Terminal page and cursor behavior | PASS |
| PAG-S06 | Nonpublic and missing recipes | PASS |
| PAG-S07 | Invalid cursor rejection | PASS |
| PAG-S08 | Anonymous ownership restrictions | PASS |
| PAG-S09 | Authenticated comment ownership | PASS |
| PAG-S10 | Original relation integrity | PASS |
| PAG-A01 | Bounded RPC and initial page | PASS |
| PAG-A02 | Exact cursor timestamp precision | PASS |
| PAG-A03 | Ownership and protected image mapping | PASS |
| PAG-A04 | Empty page with global total | PASS |
| PAG-A05 | Invalid input rejected before RPC | PASS |
| PAG-A06 | Malformed page contracts rejected | PASS |
| PAG-A07 | Sanitized action errors | PASS |
| PAG-A08 | Valid page returned by action | PASS |
| PAG-A09 | Navigation and refresh source invariants | PASS |
| PAG-A10 | Count, lazy image and UI source invariants | PASS |

SQL acceptance: 10/10.
Application acceptance: 10/10.
New credited acceptance checks: 20.
Accumulated registered checks: 562/562.

Initial application result: 6/10.
Superseded by the corrected 10/10 execution.

Final complete regression: 240/240.
Failures, cancellations and skipped tests: zero.
TypeScript and production build passed.

PAG-A09 and PAG-A10 are source assertions.
Real browser pagination and large-volume performance
validation remain pending and receive no test credit.

Evidence:
- /tmp/cocihub-audit13-validation-PwiEwW.txt
- /tmp/cocihub-audit13-correction-vkyYVP.txt

Report paths identify operator-provided execution
evidence; temporary files are not versioned artifacts.

<!-- AUDIT-13-CONSOLIDATION: 2026-12-05 -->

## Audit 14 - Consolidated acceptance register

Date: 2026-12-08.
Technical checkpoint:
dcf8d4a768a73c5c77300094169d9f71a31d104e

Previous credited baseline: 562.
New credited checks: 280.
Accumulated registered checks: 842/842.

### Credit reconciliation

| Group | New credit | Accumulated |
|---|---:|---:|
| Previous Audit 13 baseline | 0 | 562 |
| Early Audit 14 subtotal | 152 | 714 |
| VUI-04 through VUI-08 recovered subset | 5 | 719 |
| MOD-S01..12 | 12 | 731 |
| WRK-S01..14 | 14 | 745 |
| RCP-A01..20 | 20 | 765 |
| RCC-A01..08 | 8 | 773 |
| RCE-A01..15 and RCE-H01..02 | 17 | 790 |
| RCS-S01..06 and RCS-A01..06 | 12 | 802 |
| RET-S01..10 | 10 | 812 |
| ACT-H01..04 | 4 | 816 |
| ACT-H05..12 | 8 | 824 |
| ACT-H13..18 | 6 | 830 |
| CAT-S01..12 | 12 | 842 |
| General regression and corrections | 0 | 842 |

### Early historical acceptance

The subtotal of 152 was already recorded before VUI-04.
It is retained as a historical credited subtotal.

Complete individual traceability of this early subtotal
has not been recovered. Do not invent missing IDs,
criteria, reports or credit allocations.

Recoverable source suite identifiers include:

- WF-S01..12: reserved main-image workflow.
- CLQ-S01..10: transactional cleanup queue.
- CLP-S01..08: cleanup processing and retry semantics.
- RCA-S01..08: scoped worker authorization.
- VEDIT-S01..03: versioned editing compatibility.
- VWF-A01..10: versioned application workflow.
- DLV-A01..05: protected versioned delivery.

These source references are not additional credit rows.
The existence of a source test does not independently
establish its historical execution or credit allocation.

### Recovered VUI acceptance

| ID | Criterion | Result |
|---|---|---|
| VUI-04 | Real initial reserved upload and delivery | PASS |
| VUI-05 | Image replacement | PASS |
| VUI-06 | ALT-only edit | PASS |
| VUI-07 | Image detachment | PASS |
| VUI-08 | Stale editor rejection | PASS |

VUI-04 used a JPEG and an alternative valid ALT rather
than the originally planned PNG and literal ALT.

VUI-01/02/03/09/10 are not individually recovered.
No additional credits are assigned to those identifiers.

### Moderation, worker and processing suites

| Suite | Count | Result |
|---|---:|---|
| MOD-S01..12 | 12 | PASS |
| WRK-S01..14 | 14 | PASS |
| RCP-A01..20 | 20 | PASS |
| RCC-A01..08 | 8 | PASS |
| RCE-A01..15 | 15 | PASS |
| RCE-H01..02 | 2 | PASS |
| RCS-S01..06 | 6 | PASS |
| RCS-A01..06 | 6 | PASS |
| RET-S01..10 | 10 | PASS |

Individual SQL criteria remain in the versioned tests/sql
files. Application criteria remain in the corresponding
versioned tests/*.test.mjs suites.

Pre-install rollback acceptance and post-install replay
of the same checks are credited only once.

### Integrated TEST acceptance

| ID | Criterion | Result |
|---|---|---|
| ACT-H01 | Independent reader identity | PASS |
| ACT-H02 | Existing object correctly classified | PASS |
| ACT-H03 | Absent object correctly classified | PASS |
| ACT-H04 | Real worker identity and session | PASS |
| ACT-H05 | Independent administrator and author sessions | PASS |
| ACT-H06 | Direct overwrite and deletion rejected | PASS |
| ACT-H07 | Legacy/unreserved uploads and signed URLs rejected | PASS |
| ACT-H08 | Legacy RPC and direct metadata update rejected | PASS |
| ACT-H09 | Real reserved attachment | PASS |
| ACT-H10 | Concurrent stale revision rejected | PASS |
| ACT-H11 | Direct atomic administrative replacement | PASS |
| ACT-H12 | Detachment preserves binary for deferred cleanup | PASS |
| ACT-H13 | Live endpoint method and secret restrictions | PASS |
| ACT-H14 | Four worker completions and independent absence | PASS |
| ACT-H15 | Additional execution returns idle | PASS |
| ACT-H16 | Fourteen original binary fingerprints preserved | PASS |
| ACT-H17 | Real scheduled Cron execution | PASS |
| ACT-H18 | Actual HTTP scheduler execution | PASS |

The preflight initially ended with a failed final-state
assertion after ACT-H01..04 had passed.

Recovery established the actual database state.
Subsequent browser operations produced revision 11
rather than the expected revision 10 because the previous
image was detached before attaching another image.

The direct replacement criterion was not credited from
that browser report. ACT-H11 later validated the direct
replacement through the real API.

Four fixture grace timestamps were accelerated during
final worker acceptance. No extra acceptance credit
is assigned to the natural passage of the grace period.

### Catalog integrity

| ID | Criterion | Result |
|---|---|---|
| CAT-S01 | Catalog labels and slugs | PASS |
| CAT-S02 | Duplicate catalog identifiers | PASS |
| CAT-S03 | Recipe classification references | PASS |
| CAT-S04 | Ingredient relationships | PASS |
| CAT-S05 | Ingredient values and positions | PASS |
| CAT-S06 | Direct global catalog write privileges | PASS |
| CAT-S07 | Child relation write restrictions | PASS |
| CAT-S08 | Food catalog reference integrity | PASS |
| CAT-S09 | Cross-catalog active name ambiguity | PASS |
| CAT-S10 | Stored allergen evidence | PASS |
| CAT-S11 | Automatic allergen synchronization | PASS |
| CAT-S12 | Public allergen coverage | PASS |

Read-only acceptance: 12/12.
No persistent changes.

### Final general regression

| Validation | Result |
|---|---|
| JavaScript | 304/304 |
| JavaScript files | 26 |
| Failures, skips, cancellations and TODOs | 0 |
| Current SQL contract REG-S01..12 | 12/12 |
| Historical compatibility VEDIT-S01..03 | 3/3 |
| Persistent relation integrity | 29/29 |
| TypeScript | PASS |
| ESLint | 0 errors, 15 warnings |
| Next.js build | PASS |
| Static page generation | 33/33 |
| Visual checks | 5/5, operator-confirmed |
| Corrected file fingerprints | 10/10 |

Visual confirmations concern login, registration,
administrative allergen loading, autocomplete and ratings.
They are not automated browser end-to-end tests.

Eight historical pre-cutover SQL suites were not replayed:

- audit14-reserved-recipe-images.test.sql
- audit14-recipe-image-cleanup.test.sql
- audit14-recipe-image-processing.test.sql
- audit14-recipe-image-authorization.test.sql
- audit14-recipe-image-moderation.test.sql
- audit14-recipe-image-worker.test.sql
- audit14-recipe-image-retirement.test.sql
- audit14-recipe-image-schedule.test.sql

Their original evidence is retained because the original
fixtures, permissions or activation states differ from
the final active environment.

Regression credits added: 0.

### Operator-provided evidence paths

- /tmp/cocihub-recipe-processor-stBhJQ/report.txt
- /tmp/cocihub-recipe-connection-erpuVP/report.txt
- /tmp/cocihub-recipe-endpoint-xyPro9/report.txt
- /tmp/cocihub-scheduler-deploy-sCw2Vf/report.txt
- /tmp/cocihub-recipe-retirement-uYHKaJ/report.txt
- /tmp/cocihub-retirement-deploy-1QPAFH/report.txt
- /tmp/cocihub-recipe-activation-vCmTB8/report.txt
- /tmp/cocihub-activation-recovery-iZ0qQD/report.txt
- /tmp/cocihub-admin-acceptance-RCfapN/report.txt
- /tmp/cocihub-integrated-acceptance-Cn7Tay/report.txt
- /tmp/cocihub-final-image-activation-oRAGg2/report.txt
- /tmp/cocihub-catalog-integrity-Fi2rGk/report.txt
- Initial general regression report, 2026-12-08 (original path to be recovered if required).
- /tmp/cocihub-regression-lint-tVhwGG/report.txt
- /tmp/cocihub-regression-checkpoint-GwSmXN/report.txt

Report paths identify historical execution evidence.
Temporary report availability is not guaranteed.

The initial activation, recovery and administrative
reports include failed expectations and are retained
as incident evidence, not marked wholly successful.

Final credited register: 842/842.

<!-- AUDIT-14-CONSOLIDATION: 2026-12-08 -->


## Phase 15 interim consolidation — 2026-12-11

This dated section supersedes earlier current-status and next-action statements, without rewriting historical evidence. Technical baseline: `b6f58c1a8e9f8d117e7e10c85ee2c7ba9bc8e42f` (`feat/recipe-interactions`). Scope fixed at 16 main tasks; 11 consolidated (68.75%), with documented acceptance limitations. TEST only; production deployment not authorized.

Official accredited total remains **842/842**. This interim update registers new evidence separately, not as additional credited totals. Historical identifiers and coverage are incomplete; reconcile distinct cases before awarding credit, do not add repeat regression counts or duplicate SQL/HTTP/browser variants automatically.

| Evidence group | Reported outcome | Credit treatment |
|---|---|---|
| 15.08 quality/security regression | 304/304 JS; extended TS, lint, build PASS | replay, no additional credit |
| AI diagnostic tests | 8/8 mocked provider cases | candidate, pending deduplication |
| 15.09 search logical contract | 59/59 (31 actual, 28 synthetic; 1600 synthetic rows) | pending reconciliation |
| Search SQL and HTTP | 39/39 SQL; 38/38 anonymous HTTP; 19 integrity checks | overlap with contract; no automatic addition |
| SEARCH-A01..12 | 12 new JS; suite 316/316 | candidate |
| Search manual acceptance | 9/9 operator-reported | manual evidence |
| 15.10 NEXT-S01..18 | 18/18 transactional SQL; real PostgREST acceptance retained | candidate; avoid duplicate credit |
| NEXT-A01..12 | 12 new JS; suite 328/328 | candidate |
| Next HTTP performance | 21/21 observations; 7/7 route budgets | descriptive sequential sample |
| Next manual | 7/7 final operator-reported; reader recovery PASS | manual/operational evidence |
| 15.11 initial delivery | 6/6 public image GET, 3/3 negative checks | evidence, overlap review |
| Static conversions | 12 conversions; dimensions/alpha presence retained; visual 8/8 operator-reported | evidence |
| Sharp user images | 15 conversions, 2 real public + 1 synthetic | experimental evidence |
| Firefox prototype | 39/39, 6 samples, 12 conversions; no upload | operator report, distinctness pending |
| IMG-A01..14 | 14 new policy/contract checks; suite 342/342 | candidate |
| User/admin/comment functional acceptance | 13/13 operator-reported | manual evidence |
| Storage audit | read-only checks PASS; coverage INCOMPLETE, exit 2 retained | not full acceptance |

Storage details: one finalized recipe reservation, two consumed comment edit reservations, two retired comment binaries checked, anonymous authorization rejects checked private/retired paths. Both original public image hashes unchanged; third public image additional (80415 bytes, JPEG 956x538). Independent user/admin attribution and authenticated delivery remain unresolved. No browser-wide waterfall, other browser compatibility, concurrency or real large catalogue tests demonstrated.

Evidence paths (operator-supplied; temporary files not guaranteed durable):

- /tmp/cocihub-phase15-recovery-HCrsYj/report.txt
- /tmp/cocihub-phase15-security-checkpoint-YRy6CU/report.txt
- /tmp/cocihub-phase15-quality-checkpoint-3VKs4B/report.txt
- /tmp/cocihub-phase15-postgres-inventory-5KBphJ/report.txt
- /tmp/cocihub-phase15-postgres-analysis-Ya8FmT/report.txt
- /tmp/cocihub-phase15-search-contract-1EmpWZ/report.txt
- /tmp/cocihub-phase15-search-rpc-xmyqCN/report.txt
- /tmp/cocihub-phase15-search-deploy-oZoDgZ/report.txt (exit 1 whitespace guard; HTTP accepted separately)
- /tmp/cocihub-phase15-search-integration-LoSCr1/report.txt
- /tmp/cocihub-phase15-next-performance-Rpoi4a/report.txt
- /tmp/cocihub-phase15-next-backend-vxThai/report.txt
- /tmp/cocihub-phase15-next-deploy-WT4or5/report.txt
- /tmp/cocihub-phase15-next-resume-I8V4LV/report.txt
- /tmp/cocihub-image-reader-aiSu4A/report.txt
- /tmp/cocihub-phase15-next-final-checkpoint-SMYsVP/report.txt
- /tmp/cocihub-phase15-image-baseline-LoQBaF/report.txt
- /tmp/cocihub-phase15-image-preview-Q8YAad/report.txt
- /tmp/cocihub-phase15-image-integration-dHG3ho/report.txt
- /tmp/cocihub-phase15-user-images-JYJnYK/report.txt
- /tmp/cocihub-phase15-browser-images-YvDz0J/report.txt
- /tmp/cocihub-browser-repair-FuzCCo/report.txt; Firefox report 2026-12-11T17:16:26.394Z
- /tmp/cocihub-phase15-user-image-integration-HEweRV/report.txt
- /tmp/cocihub-phase15-image-storage-IpNzDW/report.txt (exit 2)
- /tmp/cocihub-phase15-image-checkpoint-hDCmDj/report.txt (exit 0)

Latest evidence SHA-256: user integration manifest 06676be7a6b8c18d91d5c8f8f76f9e52d8fcd696730ccedb0d385d9a2e94e080; JS ad2ae376bdfff38b76d529b70e94182dcc53eb54e8789cedb175d55620010efb; storage snapshot 103cf417d541b840df485a03b231ecb4cad2c86b14026ba2c3b72879e1147024; binary evidence 297aa902e07c4b1dc483458c65d141eacf25f2ed41343e572fec2a0ba339b6be; coverage 2a71ad819c39626ac79268baa7fbe217ddf217f9cafbf2124ae67542533ae244. Hashes transcribed from operator reports, not recomputed in this documentary update.

<!-- PHASE-15-INTERIM-CONSOLIDATION: 2026-12-11 -->


## Phase 15.12 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Technical checkpoint: `52052dbf19762c4c86785870b646eac6310c552e`; parent `d325385418bc8c4cb4adf0211ff9913e5292535d`. Scope remains 16 main tasks; 12 consolidated (75%) subject to successful documentary commit and remote verification. TEST only; production not authorized.

Official accredited total remains **842/842**; no new credit automatically awarded. New A11Y-A01..05 are candidate distinct source-contract checks, pending registry reconciliation. 347/347 JS includes previous 342; do not credit regression replay.

| Evidence | Outcome | Scope |
|---|---|---|
| Static inventory | 109 TSX, 668 observations | candidates, not tests or defects |
| Initial Firefox diagnosis | 6/6 operator-reported | public/form focus, mobile menu/list 320 px, editor 390 px, admin 768 px |
| A11Y-A01 | PASS | global opaque offset focus outline |
| A11Y-A02 | PASS | 11 contextual AI field names |
| A11Y-A03 | PASS | 9 label associations, instance IDs |
| A11Y-A04 | PASS | comment edit name and file input tab stops |
| A11Y-A05 | PASS | import file and tag search names |
| Full JS regression | 347/347 | no duplicate credits |
| Extended TS / ESLint / build | PASS | operator report |
| Final Firefox acceptance | 12/12 operator-reported | Tab/Shift+Tab, AI labels/accessible names, selectors, comment edit, tag search and responsive baseline |

Evidence paths (operator-supplied; temporary availability not guaranteed):
- /tmp/cocihub-phase15-accessibility-2Ue14P/report.txt (inventory PASS only)
- /tmp/cocihub-phase15-accessibility-corrections-QRAoWo/report.txt (exit 0)
- /tmp/cocihub-git-all-XQkdqF/report.txt (exit 2, local changes preserved; subsequent restoration/inventory successful)

SHA-256 verified at checkpoint: inventory 63e0c2364a3fae327dce140c94f33ee93e7859c1fc07225fa54dfcd0ccd25288; corrections manifest e89dea44784ddf42280893b817a4413bd4f3dae8fe945b36d8bc749206d1cbbc; JS 36454d04c082f63ab93260275c0105f742ce6ca86fde41d8cae55f54980920ea; TS e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855; ESLint 25328ab20aa05f0e40f4b9ce306779619e51670cd66f3f7c0c890f54dd55bfe7; build 8df768784e32a0758820c6302ea4ec174542ffbbe50342e24a51d1f6ea55ec7d. Final browser results reported by operator, not automated end-to-end or assistive technology tests. Contrast and device coverage not certified.

<!-- PHASE-15-12-CONSOLIDATION: 2026-12-12 -->


## Phase 15.13 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Inventory baseline: `85743d4c359f437ef3de945e75eddee3da5f070c`. 13/16 tasks (81.25%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

Visual inventory and classification both exit 0; no new accredited tests. Inventory and nine asset hashes verified, favicon hash verified, eight theoretical contrast pairs calculated (four meet 4.5:1 for normal text); not runtime certification. Prior 347/347 JS and 6/6 + 12/12 operator browser evidence retained without duplicate credits.

Evidence: `/tmp/cocihub-phase15-visual-v7JOKK/report.txt`; `/tmp/cocihub-phase15-visual-classification-5my9l0/report.txt`. Inventory SHA-256 `061ef1f44c78951d4deff2dba084bff38b94757374323af74d2a6a5f6f819ed9`; dossier SHA-256 `1bf88fd8129ffd74b97d71a02ef46fbd914d31d7aa9b10b9ad694b317258857c`. Favicon SHA-256 `2b8ad2d33455a8f736fc3a8ebf8f0bdea8848ad4c0db48a2833bd0f9cd775932`. Temporary reports may not persist.

<!-- PHASE-15-13-CONSOLIDATION: 2026-12-12 -->


## Phase 15.14 consolidation — 2026-12-12

This section supersedes earlier current-status and next-action statements. Baseline: `dcc75c80b819295a54e8558e0a88d69b203b6f89`. 14/16 tasks (87.5%) upon successful local documentary checkpoint and remote verification. Scope unchanged.

15.14 evidence (no new accredited credits): operator SQL inventory of published recipe images; download report 2026-12-12 10:18:36Z verified ten original bytes and JPEG decodes but exit 1 during local directory promotion; not counted as a clean run. Resume 10:22:10Z exit 0 verified pre-existing target and two staging copies; zero network requests. Offline review 10:26:13Z exit 0 verified original hashes before/after, dimensions and orientation, no detected EXIF/IPTC/XMP on ten originals and ten previews, four layouts per image. Ten Firefox gallery screenshots reviewed in conversation; no full-resolution quality or exhaustive privacy certification.

Evidence paths: `/tmp/cocihub-phase15-production-photos-C6IPHw/report.txt`; `/tmp/cocihub-phase15-photo-resume-T17R4B/report.txt`; `/tmp/cocihub-phase15-photo-review-9c9jtm/report.txt`. Library `~/CociHub-Design/production-reference` (private, outside Git). Inventory SHA-256 `dfda3a689f564e13800df75765d58f8d6fbab1bfacd7c905d46a5877fc664c40`; manifest SHA-256 `739a88b0c3e05e1131b6b1bb0223639b6ee7cb040ffae11abdea48e5598ab825`; visual-review JSON SHA-256 `85609e9b748265978e297420115a63c7df8040725266c5c050707ca7a00ba1ca`; HTML SHA-256 `4fbda05069d7511a33ab52a5f526dbbf7abf56aa30b3dd4a0b7974cd3493c805`. Temporary reports may not persist.

<!-- PHASE-15-14-CONSOLIDATION: 2026-12-12 -->


## Phase 15.15 consolidation — 2026-12-13

This section supersedes earlier current-status and next-action statements, preserving historical records. Baseline: `9d819a22d28bcead7ab78a6b113391b5355bc068`. 15/16 tasks (93.75%) upon successful local documentary checkpoint and remote verification. Scope remains fixed at 16; TEST only; no production launch authorization. Official accredited register: **911/911 (842 historical + 69 new identified criteria, counted once by test layer)**, with incomplete individual traceability of part of the historical subtotal explicitly retained. This is a cumulative register, not a single 911-test run.

### Credit reconciliation — new distinct criteria only

| Group | Added credit | Accumulated |
|---|---:|---:|
| Historical Audit 14 | 0 | 842 |
| AI-LOG-01..08 | 8 | 850 |
| SEARCH-A01..12 | 12 | 862 |
| NEXT-S01..18 | 18 | 880 |
| NEXT-A01..12 | 12 | 892 |
| IMG-A01..14 | 14 | 906 |
| A11Y-A01..05 | 5 | 911 |

The four versioned JS files were absent at Audit 14 and contain 43 identified tests (304 -> 347). AI-LOG is a separate eight-case mocked diagnostic battery from 15.08.D (operator transcript recovered in conversation, exit 0; no original local artifact required). NEXT-S checks actual PostgreSQL selection, ACL and role semantics; NEXT-A validates application integration/response contracts with mocks. Count each criterion once at its own layer. Do not separately credit replayed SQL/HTTP/browser variants, nested assertions, the 59 logical search / 39 SQL / 38 HTTP checks, the 9 REG-B groups, conversion experiments, inventories, or manual REG-D cases. The new list is grounded in versioned tests and operator reports, not an independently replayed full 911-case suite.

| Regression | Recorded result | New credit |
|---|---|---:|
| 15.15.A | 347/347 JS; 30 files; TS/lint/build PASS | 0 |
| 15.15.B | 27/27 groups; exact 141 migrations; rollback | 0 |
| 15.15.C performance | 21/21; 7/7 budgets; 75 requests | 0 |
| 15.15.C images V3 | 21/21 current observations; exit 2 for 6 evidence limitations | 0 |
| 15.15.D | 8/8 operator-reported | 0 |

A/B/performance original /tmp artifacts unavailable at V3: preserve the operator reports, not a claim of reverified original bytes. Prior A JS SHA-256 `704caa5bbcf5e1bf17412fa631dceb945a60e79b9b78dab0921165bbd9154aa5`; build `55b037be0778c52521d3d06884f54bff6d8eaf7953c665ea455c55a5563ff46a`; B acceptance `061aed6d71591864965c9c9fc2683b1642e3d28b889bdf75ae970556436c8ecd`; prior C report digest recorded later `997111950881446d80d773ea4cad1368fbc1500cd5e3b4f620e92916dc4202f8`; retained C JSON digest recorded later `6833dc06259e78d7043e617940605d77dd53a81eb395ea2437abde550b660773`. No reconstruction of missing originals. Current persistent path `~/.local/state/cocihub/evidence/phase15.15c-images-v3-sT28LX/`; verified image-results `c02a4a22c96eeac4c862ced3861732810c154de63df49997e584dbede10cdea2`, coverage `0a041717d941d36f761b720e8cb830a7743f5ff5e1f2b53ae7086de06ac5e45c`, diagnostics `7f38b59eb7298dc9149324c9580fdd33240c14d7ca743ad5896c2079c0f14967`. 12 auxiliary HTTP framing tests are script validation, not app credits. Current manual acceptance: REG-D01 Home/navigation, D02 search, D03 detail, D04 account/private recipes, D05 user upload, D06 admin upload, D07 basic responsive/focus, D08 browser network inspection, all PASS per operator. D08 supplementary Firefox captures on 2026-12-13: Disable Cache enabled; Home JPEG 200, 80.42 kB, 506 ms, lazy-img; recipe detail JPEG 200, 80.42 kB, 422 ms, img. Both retain recipe-images filter, so other-resource errors/full waterfall were not evaluated from these captures. No independent post-upload SQL attribution, quantitative browser waterfall, full AT/device or load/concurrency certification.

- SEARCH-A01: Exact RPC contract and protected card mapping — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A02: Bounded suggestions preserve the full total — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A03: Offset beyond 1000 and out-of-range pages — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A04: Invalid inputs never reach the database — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A05: Invalid response shapes and duplicate rows are rejected — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A06: Database failures are handled without exposing provider data — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A07: Complete category compatibility beyond 1000 recipes — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A08: Category pagination rejects detected catalogue changes — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A09: Short and oversized suggestion queries — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A10: Suggestions request exactly five rows — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A11: Suggestion endpoint failure preserves safe response — PASS (operator-reported; versioned JS mock/policy/source contract).
- SEARCH-A12: Listing pagination preserves filters and limits rating requests — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A01: Home one RPC, exact total and shared public mapping — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A02: Home empty and large catalogue bounded cards — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A03: Home rejects duplicate, incomplete, unfeatured and private-field payloads — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A04: Home RPC failure is sanitized — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A05: Categories one RPC preserves order and zero counts — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A06: Categories rejects duplicate, negative and unexpected fields — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A07: Related one RPC preserves ranking and maps cards — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A08: Related custom limit and empty fallback — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A09: Related rejects invalid limit before RPC — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A10: Related rejects current recipe, duplicates and over-limit results — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A11: Category detail preserves search contract and uses injected cache wrapper — PASS (operator-reported; versioned JS mock/policy/source contract).
- NEXT-A12: Home source consumes bounded selection and exact total — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A01: recipe dimensions — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A02: comment dimensions — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A03: no enlargement — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A04: invalid or excessive dimensions — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A05: animation marker detection — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A06: malformed signatures rejected — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A07: converted file MIME name bytes — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A08: comment quality — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A09: original retained when larger or encoder unavailable — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A10: animated original retained — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A11: decoding failure and URL cleanup — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A12: empty, unsupported and oversized files rejected — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A13: recipe preview uses prepared file in both editors — PASS (operator-reported; versioned JS mock/policy/source contract).
- IMG-A14: comment preparation precedes reservations and upload — PASS (operator-reported; versioned JS mock/policy/source contract).
- A11Y-A01: global keyboard focus is opaque and offset — PASS (operator-reported; versioned JS mock/policy/source contract).
- A11Y-A02: dynamic AI controls have contextual names — PASS (operator-reported; versioned JS mock/policy/source contract).
- A11Y-A03: visible AI labels are associated with unique instance ids — PASS (operator-reported; versioned JS mock/policy/source contract).
- A11Y-A04: comment edit and file controls are named without duplicate tab stops — PASS (operator-reported; versioned JS mock/policy/source contract).
- A11Y-A05: import file and tag search have explicit names — PASS (operator-reported; versioned JS mock/policy/source contract).
- AI-LOG-01: Provider rate limit — PASS (operator-reported; mocked provider / sanitized diagnostics).
- AI-LOG-02: Provider unavailable — PASS (operator-reported; mocked provider / sanitized diagnostics).
- AI-LOG-03: Generic provider error — PASS (operator-reported; mocked provider / sanitized diagnostics).
- AI-LOG-04: Textual quota error — PASS (operator-reported; mocked provider / sanitized diagnostics).
- AI-LOG-05: Empty response — PASS (operator-reported; mocked provider / sanitized diagnostics).
- AI-LOG-06: Malformed JSON — PASS (operator-reported; mocked provider / sanitized diagnostics).
- AI-LOG-07: Invalid schema — PASS (operator-reported; mocked provider / sanitized diagnostics).
- AI-LOG-08: Successful recipe import — PASS (operator-reported; mocked provider / sanitized diagnostics).
- NEXT-S01: Three secure function contracts — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S02: Exact published recipe total — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S03: Bounded Home selections — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S04: Featured recipe selection — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S05: Latest recipe selection — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S06: Disjoint Home selections — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S07: Exact public Home card contract — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S08: Complete category inventory — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S09: Exact category counts, zero counts and ordering — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S10: Related recipe scoring, card contract and limits 1/3/24 — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S11: Private seed excluded for anon — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S12: Missing seed returns empty array — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S13: Five invalid limits rejected with 22023 — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S14: Null seed rejected with 22023 — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S15: Simulated authenticated owner sees private fixture — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S16: Owner Home equals anonymous public selection — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S17: Owner category counts exclude private data — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).
- NEXT-S18: Owner related results equal anon; private seed excluded — PASS (operator-reported; installed PostgreSQL semantics / ACL / role isolation).

<!-- PHASE-15-15-CONSOLIDATION: 2026-12-13 -->


## Phase 15.16 final handoff — 2026-12-13

This section supersedes earlier current-status and next-action statements; historical records remain intact. Entry checkpoint: `0750a0ec62a0b172dfd955481cc9ab97a247034c`. Scope: 16/16 (100%) only upon successful local documentary commit and remote verification. No application changes, new tests, migrations, worker activation or production deployment in this documentary task. 911 accumulated criteria (842 historical + 69 distinct), not a single 911-test run.

No new credits or application tests in 15.16. Final cumulative register 911/911, historical traceability gaps retained. Eight current persistent artifacts and design library manifest verified, ten originals rehashed locally (inventory check, not acceptance credit). EVIDENCE_INDEX lists exact digests and historical availability; no original evidence fabricated. Prior 15.15.C exit 2 and six review limitations remain. Manual uploads not independently attributed in Storage; browser screenshots filtered; no full waterfall, WCAG, AT/device, load or concurrency certification.

<!-- PHASE-15-16-CONSOLIDATION: 2026-12-13 -->

## Phase 16 — Fuselage incremental checkpoint (2026-12-13)

Entry checkpoint: `9edfebc1ec969fce0d28470cd5fba74f5c53a46c` (15.16). This is an incremental Phase 16 fuselage checkpoint, not a phase closure, release approval or deployment. Local TEST only. Historical limitations and release gates remain. New checkpoint becomes consolidated only after local commit and remote SHA match; do not infer its own SHA. Official accrued criteria remain **911/911** (842 historical + 69 distinct); zero new credits at this checkpoint, pending explicit deduplication and accreditation. 47 satisfactory operator observations across 48 entries (one V1.2 color observation resolved via CTA); not 47 distinct new tests.

Eight final source paths verified from original Git blobs and the approved generators. Latest V1.4 ESLint/TypeScript PASS; combined optimized build exit 0, 33/33 generated, compilation 3.2 s, TypeScript 28.4 s, TEST public URL verified. Build emitted three `PUBLIC CATEGORY SUMMARIES RPC ERROR` and one `PUBLIC HOME SELECTION RPC ERROR`. Operator reported 5/5 runtime checks (Home real data, categories, catalogue, sitemap dynamic routes, no new RPC messages during those checks). Cause unknown; possible prerender/request context interaction is a hypothesis only. Track as `P16-RPC-01`, non-blocking for this graphical checkpoint, review before release. No change to RPC services or permissions. No new SQL, migration, worker activation, dependency change or production access; previous 347 JS and 141 migrations are historical evidence, not rerun in this checkpoint. Not a new comprehensive accessibility, security or performance certification.

Operator-reported manual acceptance, grouped (not independent automated tests):

| Group | Satisfactory | Total | Disposition |
|---|---:|---:|---|
| THEME-M01..08 | 8 | 8 | Light/dark/system, reload, routes, tabs, mobile, hydration |
| HEADER-M01..12 | 12 | 12 | Themes, icons, selected state, active route, logo, desktop/mobile, account/admin, keyboard |
| THEME-ANIM-M01..08 | 7 | 8 | Both directions, rapid switching, mobile, focus, persistence; color concern resolved via CTA |
| CTA V1.3 | 5 | 5 | Both palettes, text/buttons, links, mobile |
| FOOTER-M01..06 | 6 | 6 | Both palettes, original logo/slogan, spacing, links, mobile |
| Compact V1.4 | 4 | 4 | Toggle, system, reload/tabs, mobile/keyboard |
| Optimized build runtime | 5 | 5 | Home/counters, categories, catalogue, sitemap, no new RPC errors |
| Total | 47 | 48 | One superseded observation; 0 new credits |

Footer static contrast minimum 4.64:1 light and 5.55:1 dark for specified text pairs; not full WCAG assessment. Runtime results are operator statements, not independent browser recordings or curl HTTP evidence. Previous V1.2 selector replaced by V1.4; do not credit both for same behavior. CTA original local report found and hashed; later footer and V1.4 byte verification also retained.

<!-- PHASE-16-FUSELAGE-CHECKPOINT: 2026-12-13 -->


## Phase 16 — Shared systems incremental checkpoint (2026-12-13)

Entry: `0be2c427b42b1fec284861be556475b2ad4522d2` (Fuselage). This section supersedes earlier next-step instructions for shared systems; historical evidence is retained. Five shared component families integrated and initially accepted in local TEST, not full Phase 16 closure or release certification. Main actions formally closed remain 0/12 pending explicit scope reconciliation; official accumulated criteria **911/911** (842 historical + 69 distinct), zero new credits. Operator-reported observations: Fuselage 47 satisfactory of 48, Systems 36/36, compiled regression 8/8; accumulated 91 satisfactory of 92 observations, not distinct new criteria. No production authorization, deployment, migrations, new dependencies or worker activation. New checkpoint is consolidated only after local commit and remote SHA equality; do not infer its own SHA.

CP-01: 13/13 source hashes before/after build; Next.js 16.5.1, optimized build exit 0, 33/33 generated, compile 9.3 s, TypeScript 13.8 s. ESLint and TypeScript previously PASS in final Feedback recovery. CP-02: operator-reported 8/8 compiled runtime checks; eight GET routes HTTP 200, status only. CP-03: 9/9 original reports indexed, failure and successful HTTP reports separately retained. `P16-RPC-01` remains open: three category summaries and one Home selection RPC messages during build (same pattern as Fuselage); no new RPC errors observed during operator runtime checks. Cause not verified. Non-blocking for this graphical checkpoint, review before release. No claim of full security, performance, accessibility or release certification. Historical release gates and evidence limitations remain.

### Validation register (operator-reported manual checks)

| Group | PASS | Total | Coverage |
|---|---:|---:|---|
| Buttons | 5 | 5 | Themes, hover/focus, two Home links, mobile |
| Search | 8 | 8 | Themes, real suggestions/images, keyboard, navigation, empty/rapid input, connection error/recovery, mobile |
| Cards | 8 | 8 | Themes, photos/metadata, iconography, art/fallback, links/data, motion/focus, mobile |
| Tags | 8 | 8 | Themes, difficulty, gold distinctions, metadata, data absence, card coherence, mobile |
| Feedback | 7 | 7 | Themes, empty search, invalid search, out-of-range recovery, regression, mobile |
| Compiled runtime | 8 | 8 | Home, catalogue, categories, autocomplete, states, themes, sitemap, no new RPC messages observed |

HTTP status observations from CP-03 successful run (seconds, single local request each):

| Route | Status | Seconds |
|---|---:|---:|
| / | 200 | 0.272723 |
| /recipes | 200 | 0.699568 |
| /categories | 200 | 0.449452 |
| /categories/cocina-mexicana | 200 | 0.341276 |
| /recipes?search=zzztie999 | 200 | 0.281767 |
| /api/recipes/search-suggestions?q=pollo | 200 | 0.214920 |
| /sitemap.xml | 200 | 0.151743 |
| /robots.txt | 200 | 0.074599 |

Status only, not body validation, load test or production performance. Prior phase 15 automated/SQL evidence not rerun or recredited here.

Incidents retained: Cards V1.0 duplicated star anchor (preflight stop), R1 static-components lint failure (R2 static JSX fixed), Feedback second/failed preflight against already-installed tree (recovery exact bytes and static PASS; first successful original not established), CP-03 initial connection refused (all eight GET requests blocked, no route regression proven; restart and subsequent HTTP 8/8 PASS). No reset or fabricated original reports.

<!-- PHASE-16-SYSTEMS-CHECKPOINT: 2026-12-13 -->


## Phase 16.03 — Home incremental checkpoint (2026-12-14)

Entry checkpoint `a0f08198fefb7ecc31919f38c3da47be086dee5a`. Home blocks A–E accepted in local TEST; F CP-01–03 passed, CP-04 documentation here, CP-05 commit and remote verification pending. This supersedes older Home next-step instructions, preserving historical records. Home action 16.03 can be marked consolidated only after CP-05; do not infer its new SHA or close other main actions automatically. Main-action accounting still requires explicit reconciliation (prior formal baseline 0/12). 911/911 distinct accumulated criteria unchanged; 130 satisfactory manual observations (91 previous + 39 Home), not new criteria. No production authorization or release certification.

CP-01: 24 exact paths/hashes before and after build, Next.js 16.5.1, exit 0, 33/33 static-generation tasks, compile 14.3 s, TypeScript 15.5 s. Public TEST URL and presence of publishable key verified, not all service credentials. CP-02: 7/7 operator-reported compiled runtime checks; 34/34 HTTP 200 with selected HTML/JSON/XML checks and 20/20 served WebP byte hashes. CP-03: nine original report hashes verified, tenth runtime report indexed now. No migrations, new dependencies, new periodic DB requests, production deployment or worker activation. ESLint/TypeScript passed during integration. Preserve protected recipe image/auth/RLS and RPC contracts; new public assets are only approved editorial art.

P16-RPC-01 remains open: three category summaries and one Home selection RPC messages during build; no new RPC errors observed by operator during runtime. Root cause unverified; investigate before release. P16-HOME-ART-01: earlier aesthetic concern addressed by accepted enlarged chamfer, carousel and editorial sections; overall Home acceptance reported. Formal aesthetic closure to be confirmed in checkpoint review, not a functional blocker. No full release, accessibility, load or security regression claimed.

### Home validation register

| Group | PASS | Total |
|---|---:|---:|
| Hero V1.0 | 8 | 8 |
| Hero V1.2 | 7 | 7 |
| Carousel V1.3 | 10 | 10 |
| Home categories V1.0 | 7 | 7 |
| Compiled manual regression | 7 | 7 |
| Home individual observations | 39 | 39 |

V1.4 and editorial overall visual acceptance recorded separately, no additional individual checks credited. HTTP: 14 non-art GET responses and 20 art GET responses, all 200. Home contains brand, carousel, cultural cards, featured/latest sections; six category headings and one recipe detail heading; JSON parsing and XML sitemap root checked. Single local request timings (seconds): Home .566; recipes .467; categories .176; cultural details .157–.254; empty-search .200; suggestions .072; sitemap .103; robots .012; recipe detail .636; assets .003–.005. No production performance inference. HTTP does not establish all content, client interactions or RPC absence. No artificial mutations to reproduce absent scenarios.

Incidents retained: V1.3 missing ZIP preflight (exit 1, rerun PASS); initial build port 3100 occupied (exit 1, stop server then PASS). Historical P16-RPC-01 persists. Prior release gates retained.

<!-- PHASE-16-HOME-CHECKPOINT: 2026-12-14 -->


## Phase 16.04 — Categories incremental checkpoint (2026-12-15)

Entry checkpoint `aa1ae091c6dace4428d2a964c57f19a9eade72ae`. Diagnosis and A/B/C/E accepted; D custom icons deferred, F CP-01–03 passed, CP-04 documentation here, CP-05 pending. **Partial scope consolidation only**: do not mark 16.04 fully closed while D remains pending. Do not infer the future checkpoint SHA. Prior Home checkpoint and all release gates remain. Main-action accounting still requires explicit reconciliation. 911/911 historical distinct criteria unchanged; 168 satisfactory manual observations (130 prior + 38 categories). TEST only; no production authorization.

CP-01: Next.js 16.5.1, compile 12.6 s, TypeScript 12.9 s, 33/33 static generation tasks, exit 0; seven accepted source hashes preserved. CP-02 operator 8/8, including no new runtime RPC messages observed. CP-03: 45 GET requests, 43 HTTP 200 and two expected 307 redirects; 22/22 public asset bodies match approved SHA-256; XML sitemap 22 unique absolute URLs and sampled populated/empty category policy. Source/evidence manifests unchanged. Local TEST public URL and public-key format checked, running process environment not independently attested. No database mutations, migrations, production deployment, worker activation or full release certification.

Open P16-RPC-01: three category summaries and one Home selection RPC messages during build; root cause unverified, review before release. P16-CAT-ART-01: 31 custom icons pending, preserve current alternatives. Live category with >24 published recipes remains unavailable for multipage integration validation; isolated simulations are not a live dataset. No artificial TEST data inserted.

### Validation register — categories

| Group | PASS / reported total |
|---|---:|
| IDX-M01–10 | 10/10 |
| VIS-M01–05 | 5/5 |
| HERO-M01–08 | 8/8 |
| PAG-M01–07 | 7/7 |
| CAT-CP02-M01–08 | 8/8 |
| Total manual observations | 38/38 |

Pagination isolated: 13 parsing/offset cases; six simulated sizes 0, 1, 24, 25, 53, 2000, plus bounded controls, large total and featured selection. No live multipage assertion. HTTP: eleven cultural details, traditional, out-of-range, two invalid-parameter 307 to canonical category, Home, catalogue, empty search, JSON suggestions, sitemap, robots, one actual recipe detail and 22 graphic resources. Single local timings: Home 1.760 s, recipe detail .838, Mexico .516, index .413, catalogue .403, Japan .340, Spain .267, autocomplete .215, traditional .189, sitemap .128; assets .002–.026. Not load testing, browser JS coverage or independent RPC log assertion. Earlier index rerun preflight exit 1 retained; original successful report recovered. No duplicate criteria credits.

<!-- PHASE-16-CATEGORIES-PARTIAL-CHECKPOINT: 2026-12-15 -->


## Phase 16.04.D — Custom category iconography V1.0 (2026-12-15)

Entry checkpoint `a0ca49a309de95ca794faf986acbfd6671acd117`. Artistic acceptance by Sergio and Sandra, followed by user-reported localhost ICO-M01–08 PASS (8/8). Installed 31 approved transparent 128×128 WebP illustrations, rendered at 56×56 in the public category index only; 15 ingredient, 15 preparation and 1 style. Original PNG masters preserved outside this implementation. Eleven cultural flags, existing panoramic headers, Home, category detail and data/pagination contracts preserved. No new query, migration, production deployment or worker activation. Normalized configured category names select explicit static artwork; cultural guard and legacy fallback retained. No activation on other surfaces without separate visual acceptance.

Installation report `phase16-category-icons-v10-Zp7bFa/report.txt`, SHA-256 `1a246382a2d1033545bc7be3a256ad6ea8471e9c342b0a75bf15fa7711f0e5e6` (verified against all 33 accepted written-file hashes). Targeted production-mode TEST build completed; HTTP checks 36/36 (31 exact icon bodies and five pages), 31 index image references at 56×56, 11 cultural links. Public RPC diagnostic messages: build 4, targeted runtime 0; counts are log observations, not root-cause analysis. Previous 38 category manual checks + 8 = 46; accumulated 168 + 8 = 176 satisfactory manual observations. 911 historical distinct criteria unchanged. No extra manual or load-test credit from HTTP checks.

P16-CAT-ART-01 resolved for accepted public-index scope, conditional on successful final commit/push verification. 16.04 planned interventions complete after checkpoint, with outstanding P16-RPC-01 and live multipage validation (>24 real published recipes in a category) retained as release obligations. Five cultural paintings still pending where no artwork exists; approved fallback remains. No release authorization or automatic reconciliation of other main-action counts. Next proposed action 16.05.00 search/catalogue diagnosis, then CH-MET-001 proposal/demo/approval workflow. Do not invent a future SHA; verify HEAD and remote. Terminal 3 remains stopped.

Manual IDs ICO-M01 ingredients, M02 preparations, M03 traditional, M04 cultural flags, M05 harmony, M06 transparency/themes, M07 responsive, M08 regression: PASS by user. HTTP tests are targeted compiled-runtime evidence, not a second manual acceptance.

## Phase 16.05 — Search and catalogue checkpoint (2026-12-16)

Entry checkpoint `819eed8569a75fabd4326f0718003c1f31ce6199` (branch `feat/recipe-interactions`), CociHub-TEST. 16.05.00 diagnostic; 16.05.B catalogue search; additional Home iconography; 16.05.C filters/order; 16.05.D responsive grid; 16.05.E numbered pagination and recovery; 16.05.F CP-01/02 build and HTTP integration. All planned implementation blocks accepted within available TEST scope; final documentation and normal local commit/push verification (CP-03) are required before the new checkpoint is authoritative. Phase 16 and release remain open.

Sergio reported SRC-M01–10 10/10, FLT-M01–12 12/12, GRD-M01–08 8/8 and final graphical acceptance 5/5 PASS; 35 explicitly numbered manual PASS observations, separate from the preceding 176 observations (211 raw reported observations if accumulated, not distinct criteria). Home illustrated cards separately accepted by screenshot; pagination screenshots and continuation approved, but no separately asserted 10/10 pagination checklist. Historical 911 distinct criteria unchanged; no duplicate credits for HTTP or isolated tests. Final graphical acceptance covers desktop without order-selector horizontal overflow, tablet, mobile, clear/dark states and browser console as operator-reported, not direct automation.

CP-01 production-mode TEST build on Next.js 16.5.1/Turbopack: compiled 16.4 s, TypeScript 17.5 s, static generation completed 33/33; ESLint and TypeScript PASS, exact eight pending source paths unchanged. CP-02 compiled local loopback server: 31/31 HTTP requests (30 expected 200, one expected 400; JSON/no-store contract), two published recipes and two cards; five invalid page inputs returned first-page data; filtered and unfiltered recovery targets followed, query preservation checked; seven order options, Home/categories/sample category/recipe and sitemap responsive to HTTP. No production deployment. P16-RPC-01 stays open: four build messages (three category summaries, one Home selection); zero during targeted runtime. Root cause not established; no full security, load or production certification.

Release gates retained: real catalogue with >24 published recipes; genuinely empty unfiltered catalogue; real category with >24 published recipes (separate gate); P16-RPC-01; historical outstanding release/security/accessibility obligations. No synthetic fixtures, DB mutation, migration, production action, dependency or worker activation. Five outstanding cultural paintings retain the approved fallback; 31 existing static WebPs, flags and panoramas preserved. No unrelated main-phase count reconciliation or release authorization.

Validation register: SRC-M01–10 10/10, FLT-M01–12 12/12, GRD-M01–08 8/8, final CP-02 graphics 5/5 (operator-reported). Pagination evidence: 0/abc and unavailable screenshot, CP-02 GET abc/0/-1/1.5/huge page fallback plus recovery and query preservation. Diagnostic 23 HTTP requests; grid 50 arithmetic; 16 page parsing, 92 simulated window/range, 23 serialization (131 summed individual checks; simulations 0,1,24,25,53,2000; extra cap not double-counted). Build CP-01 PASS; CP-02 31 HTTP. No independent browser JS test from GET checks; no fake data for missing live cases.

## Phase 16.06.00.R — Theme bootstrap and dynamic 404 recovery checkpoint (2026-12-16)

Entry checkpoint `0e6786b76f32370e724afe707a179a847f52dd8a` on `feat/recipe-interactions` (local CociHub-TEST). Both 16.06.00 diagnostic versions stopped on the recipe-specific raw HTTP HTML 404 contract, while two published recipe details rendered their core sections. Operator browser screenshots subsequently showed the custom recipe 404 and exposed the React inline-script warning and nonworking theme control. Preserve the two original failed reports; do not retrospectively mark the raw-HTML contract PASS.

16.06.00.R1: only `src/app/layout.tsx`, `src/lib/theme/theme-bootstrap.ts` and new `src/components/layout/theme-bootstrap.tsx` were changed. ESLint, TypeScript, 20 isolated initial theme cases, remount/storage/system handling and SSR markup checks passed. The root supplies trusted, self-contained early script source to the React bridge; the server emits it for early initialization and a fresh client mount restores the theme through the layout effect without rendering a client-inserted script. The runtime refreshes the current root and avoids duplicate listener sets. No changes to theme selector UI, CSS, route notFound(), recipe data/permissions or artwork.

16.06.00.R2: CP-01 ESLint and build PASS with Next.js 16.5.1 in production mode against TEST; four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime. CP-02 completed ten GET requests (seven HTTP 200, three HTTP 404). Both real published recipe details checked core sections, guest gates, share labels, allergen warning/coverage and related bounds; allergen coverage remained incomplete for both, not a nutritional or safety certification. Six raw HTML responses emitted one early theme script and the emitted implementation passed ten isolated preference/system combinations (reused identical script evidence, not 60 distinct criteria). Home, category index, existing recipe mask and sitemap regression contracts passed.

Sergio confirmed the seven DEV checks THM-R01–THM-R07 and all five final local production-mode TEST checks THM-CP02-M01–M05 (12 operator-reported PASS observations, not 12 new distinct audited criteria). The final five cover Home/selector, published detail/theme, dynamic recipe 404/theme/reload, global 404/recovery and console. These are operator-reported manual checks; GET and isolated JavaScript are not browser hydration, first-paint or independent browser certification.

Two technical observations remain open: P16-RPC-01 (four build diagnostics, zero targeted runtime diagnostics; root cause unresolved); dynamic recipe 404 raw HTML discrepancy (both request profiles returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script; global 404 returned complete custom markup and anchor). Dynamic recipe browser functionality is accepted by the operator, but the original raw-HTML contract is explicitly NOT certified. Keep the distinction in future SEO/SSR review. Existing live multipage, empty catalogue, food data, security/accessibility and other release gates remain open. No fixtures, DB mutation, migration, production deployment, worker activation or unrelated scope changes.

Consolidation is conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next: 16.06.01 recipe-detail editorial design, following proposal/demo/feedback/approval before implementation.

THM-R01–THM-R07: 7/7 collectively confirmed; THM-CP02-M01–M05: 5/5 explicit PASS. R2 10 GET responses, 7 expected 200 and 3 expected 404; two qualified recipe-404 observations, not raw HTML PASS. Global custom 404 raw HTML PASS. No independent browser JS, first-paint timing or full production verification.

## Phase 16.06.01 — Recipe detail editorial V1.2 checkpoint (2026-12-16)

Entry checkpoint `00835b87909a7e4cd73de9b7c5a04368851a7127` on `feat/recipe-interactions` (local CociHub-TEST). V1.0 editorial recipe detail accepted by Sergio and Sandra after proposal/demo. Four exact implementation paths: public recipe slug page, global CSS (scoped detail rules), recipe ingredients component and new print button. Preserved original data fetching, metadata, 404, allergen warning/coverage, engagement and guest gating contracts; protected services, theme recovery, related cards and approved assets remain unchanged. Hero uses an unmasked recipe photo; original mask asset remains retained. Ingredient checklist is local view state, not persistent favorites; original scaling rules are unchanged. V1.1 widened the editorial desktop container and adjusted margins; V1.2 increased detail typography while preserving earlier CSS as an exact prefix. No Home/catalogue redesign, fabricated recipe data or new dependencies.

Operator-reported DEV acceptance DET-M01–DET-M13: 13/13 on V1.0 (header/photo, times/servings, quantity scaling/reset, ingredient checklist/progress/reset, steps, section navigation, additional info/allergens, community/related cards, sharing/printing, both themes, responsive layout and regression). Subsequent V1.1/V1.2 refinements received aesthetic feedback and final V1.2 visual acceptance. No fresh 13/13 functional run on V1.2 or independent browser regression is asserted. Keep 911 historical distinct criteria unchanged; record these 13 operator observations once without reconciling historical aggregate action/observation counts here.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS, public URL and public-key format/role guard (not full environment attestation), exact accepted paths/hashes before and after the build. Four targeted public RPC/data diagnostic log lines during build, zero during controlled runtime; P16-RPC-01 remains open, root cause not established.

CP-02: 12 completed targeted GET requests (nine expected HTTP 200 and three expected HTTP 404); two real published recipe detail samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions control present in both. Both passed raw HTML editorial structure, anchor/print labels, initial checklist/progress, guest gates, share labels and allergen warning/coverage contracts; coverage incomplete in both (not food safety certification). Two local compiled CSS deliveries and markers verified, not computed style. Six HTML responses emitted an early theme script passing ten isolated preference/system combinations; repeated cases are not distinct criteria. Home, category index, existing mask and sitemap checks passed. Controlled local server stopped.

Dynamic unknown recipe returned HTTP 404 with raw noindex and marker, without raw H1/recovery anchor/early script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 returned HTTP 404 with custom raw H1/recovery and noindex. Browser-like headers are not browser JS/hydration, first paint or visual evidence. Preserve prior operator theme/404 acceptance and the original failures. Real multipage, empty catalogue, food data, accessibility/security, final cross-browser/production-mode interaction regression and other release gates remain open.

Scope consolidation conditional on CP-03 exact local/remote checkpoint verification; no invented future commit SHA. Next approved main scope 16.07 Mi CociHub: diagnosis and proposal/demo/feedback/approval (CH-MET-001) before implementation. No fixtures, DB mutation, migration, production deployment, worker activation or full release authorization.

DET-M01–DET-M13: 13/13 operator-reported on V1.0. V1.1/V1.2 static lint/TypeScript and final visual acceptance. CP-01 build/lint PASS; CP-02 12 GET, 9 HTTP 200 and 3 HTTP 404, two qualified 404 observations. No additional final browser PASS inferred.

## Phase 16.07 — Mi CociHub editorial checkpoint (2026-12-17)

Entry checkpoint `5da9ba569639633f3329414e124da6f5de5eb1ee` on `feat/recipe-interactions` (local CociHub-TEST). Consolidate 16.07 design scope after verified documentation and clean local/remote checkpoint; not a full release sign-off. 22 accepted source paths: 18 tracked modifications, four new files; eight living documents appended separately. Preliminary diagnosis 16.07.00: 107 baseline Git blobs, five private guest routes, no live authenticated safety certification. Original application identity, public header/theme, existing auth, queries, actions and moderation contracts retained.

16.07.01 Mis recetas editorial V1.0: genuine own-recipe data, status filters and counts, search/order, card/list views and current-page state; existing published-edit server action with explicit inline confirmation. 16.07.02 Mi perfil V1.0: original welcome card, avatar/data forms and image origin controls retained; six provisional oil illustrations in one approved WebP sprite, original preset identities and gradients retained. R1 verifies exact installed files following duplicate-run STOP. R2 ranks automatic image candidates by validated session identity (per-user fallback if unavailable) and advances through inaccessible images; operator retest of PER-M09 still failed. P16-PER-01 remains OPEN/DEFERRED by operator; no claim of correction. 16.07.03 Mi CociHub V1.1: editorial dashboard, real recent recipes, four status counters and quick links, no modal substitutes; V1.0 test fixture STOP retained, V1.1 corrected test stub without changing proposal bytes. V1.2 shortened desktop fade, mobile gradient and image selection behavior unchanged. 16.07.04 editor V1.0: wider layout, thumbnail, mobile step disclosure, original help content/styles retained apart from responsive placement; approved artwork, theme-aware feedback, real inputs/actions, original save/continue/review gates, no autosave or new database query.

Operator-reported TEST browser acceptance: REC-M01–M10 10/10; PER-M01–M08 and M10–M14 13/14 with PER-M09 FAIL after R2; HUB-M01–M12 12/12 on V1.1 and separate V1.2 fade visual approval (not a fresh 12/12); EDT-M01–M15 15/15, no observations. Total 50/51 distinct operator criteria; one deferred failure. Proposals approved by Sergio and Sandra. Do not modify or reconcile historical aggregate counters here; these are phase-specific observations.

CP-01: ESLint and Next.js 16.5.1 production-mode TEST build PASS; public URL/key format and role guard (not full environment attestation), exact accepted paths/hashes before/after. Four targeted public RPC/data diagnostic lines in build, zero in controlled runtime; P16-RPC-01 OPEN, root cause not established.

CP-02: 59 completed targeted GETs: 42 HTTP 200, 14 HTTP 307 (five unauthenticated private routes plus all nine editor-step queries to a placeholder UUID; expected session-required redirect), three expected HTTP 404. Login GET 200, no login submitted. All 31 original category WebPs + one profile preset sprite delivered byte-for-byte. Two published recipe samples, ingredient rows 5/4, steps 3/3, related cards 1/1, portions controls both present; editorial/guest/allergen contracts PASS, coverage incomplete (not food safety certification). Two compiled CSS deliveries, six HTML early-theme script checks with ten isolated preference/system cases (not distinct new criteria). Home, category index, catalogue, recipe detail, sitemap and original mask regressions passed. Local controlled server stopped. No real authenticated production browser interaction or RLS isolation verified by these GETs.

P16-RPC-01 follow-up, 2026-12-17: operator reported two public RPC console messages on localhost (Home selection and category summaries) plus the resulting Home error. Inspected shared server-client path and both catch blocks hide the original exception; neither cause nor a fix is inferred. Diagnostic V1.0 run 2T1egW: both public RPCs returned HTTP 200 in isolated DEV and production settings (42 categories, two public recipes, featured/latest 1/1); three guest localhost probes returned ECONNREFUSED, so exit 1, not a failed RPC. After starting DEV server, run jgfZoq: all four isolated anonymous read-only RPC GETs again returned HTTP 200 and all three guest localhost GETs (Home, categories, catalogue) returned HTTP 200 with expected HTML markers and no tested error markers; exit 0. Both used .env.local, TEST URL/public-key guard and DNS succeeded; source blobs, Git status/diff/index/HEAD unchanged, 22 pending paths. This is a bounded diagnostic, not equivalent to actual SSR POST RPCs, authenticated cookies, real browser console or Next prerender/request context. No new authenticated browser decision or final root cause has been reported, so P16-RPC-01 stays OPEN and must be investigated before release. No source or DB changes were made by either diagnostic. Preserve both STOP/PASS reports separately.

Dynamic unknown recipe HTTP 404 with raw marker/noindex, no raw H1/recovery anchor/early theme script in both request profiles; qualified observation only, original raw dynamic-404 HTML contract NOT certified. Global 404 delivered custom raw heading/recovery and noindex. Browser-like headers are not real browser execution, hydration, first paint or computed styles. Real multipage, RLS/account isolation, authenticated production saves/uploads/review transitions, accessibility/security, and other release gates remain open.

Next approved main scope: 16.08 authentication diagnosis, then CH-MET-001 proposal/demo/operator feedback/approval before changes. No fixtures, DB mutation commands, migration, production deployment, worker activation or authorization for release. No invented checkpoint SHA; record actual local/remote SHA in private checkpoint report after explicit CP-04.

Operator-reported TEST browser acceptance in chat, 2026-12-16 to 2026-12-17. This transcription is not independent browser testing.
Mis recetas V1.0 (10/10 PASS)
REC-M01 composition/margins/type; M02 status counters/filters; M03 search; M04 sort; M05 card/list; M06 draft editor; M07 navigation from hub; M08 themes; M09 responsive; M10 console.
Mi perfil V1.0 (13/14 PASS)
PER-M01 composition/margins/type; M02 original welcome card; M03 avatar controls; M04 profile data/validation; M05 save/discard; M06 six oil illustrations; M07 own-recipe images; M08 custom upload; M09 FAIL automatic image selection; M10 preview/hub match; M11 themes; M12 responsive; M13 keyboard/accessibility; M14 console.
PER-M09 retested after R2 and still failed. Operator requested pause; P16-PER-01 OPEN/DEFERRED. No inferred success from source checks.
Mi CociHub V1.1 (12/12 PASS)
HUB-M01 composition/margins; M02 hero/avatar/identity; M03 manual photo and fade; M04 four status counters; M05 status routes; M06 recent recipes; M07 recent draft editor; M08 quick links; M09 navigation/logout; M10 themes; M11 responsive; M12 console.
V1.2 reduced fade; operator visually reviewed and approved final result. No fresh 12/12 functional test asserted on V1.2.
Recipe editor V1.0 (15/15 PASS)
EDT-M01 header/margins/composition; M02 basic info; M03 servings; M04 classification/art; M05 ingredients; M06 steps/reorder; M07 times/calculations; M08 image/alt text; M09 additional info; M10 review/requirements; M11 original help panels; M12 saves/navigation; M13 themes; M14 responsive; M15 console. No observations reported.
Total 50/51 distinct operator criteria PASS; 1 FAIL deferred. Design proposals approved by Sergio and Sandra, preserving original profile welcome card and original editor help panels. No modal replacements for actual pages.

CP-01 lint/build PASS; CP-02 59 GETs (42x200, 14x307, 3x404), two qualified dynamic 404 observations; no independent authenticated production-mode browser certification. P16-RPC-01 diagnostics: first exit 1 (localhost not reachable), second 7/7 bounded HTTP probes PASS; do not infer original authenticated/prerender error resolved.


## 2026-12-20 — Phase 16.08 authentication consolidation and P16-RPC-01 R1

Entry checkpoint: `dc9cd3f3530251927f55462ebc423b58e948e60c`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. The 16.08 scope is accepted in TEST; consolidation is conditional on the explicit commit and verified local/remote SHA equality and clean tree. No future checkpoint SHA is presumed or production release authorized.

Operator reports: AUT-M01–M12 12/12 editorial acceptance; password recovery 6/6 real TEST criteria; successful registration/email confirmation and received password-change notification; COR-M01–M12 12/12 secure email change; ART-M01–M09 9/9 final artwork acceptance. These are scoped operator reports, not independently rerun browser or security certification. Do not double-count the 39 named criteria into earlier totals; main-action accounting still requires explicit reconciliation.

Technical evidence: initial 16.08 validation STOP (build exit zero but known RPC markers present); R1 later PASS with Node 24, Next 16.5.1, lint/noEmit/build in production mode against TEST with both experimental flags disabled, two isolated anonymous SSR SDK POSTs HTTP 200 with valid shapes, and 20 bounded guest GET contracts. R1 moves client acquisition outside the catch in the two public RPC services only. This avoids swallowing initialization/control-flow exceptions; mocks confirm propagation and existing RPC result/error behavior. No original exception type was captured. P16-RPC-01 remains OPEN (prerender symptom recovered in this bounded build; original authenticated browser incident/root cause not verified). Retain earlier STOP and PASS reports, not just the successful result.

P16-PER-01 remains OPEN/DEFERRED; original raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), authenticated production workflows, actual Google OAuth/complete-profile workflow, RLS/account isolation, accessibility/security, and other release gates remain open. No schema/migration, policy, dependency, worker or production configuration changes are authorized by this consolidation. The TEST-only password recovery and email-change capabilities stay disabled in production mode until a separate reviewed enablement/release step.

### 16.08 scoped acceptance register (operator-reported)
- AUT-M01–M12: visual composition/identity, login, register, confirmation, errors, password visibility, navigation, three theme modes, responsive, painting, TEST login, console — 12/12 PASS.
- Recovery real TEST: email link -> form; mismatch rejection; password saved; old password rejected; new password login; used link cannot reset again — 6/6 PASS.
- Registration and confirmation successful; password-changed mail received after enabling TEST notification (additional observations, not numbered criteria).
- COR-M01–M12: design/navigation/responsive; unauthorized protection; current credentials/email validation; both emails; branded mail/logo; bad codes; first confirmation unchanged; second confirmation/local logout; new email login/old rejected; profile/recipes/photos preserved; used/expired code rejection; reversed order — 12/12 PASS.
- ART-M01–M09: seven mapped surfaces, fit/themes/responsive, navigation/forms/console — 9/9 PASS.
- Total 39 scoped numbered operator criteria across these four sets; not independent reruns or cumulative historical registry adjustment.

### Technical validation (private reports, separate from manual criteria)
- 16.08.00 isolated app-origin/public-key tests + 12 bounded guest HTTP contracts PASS on laptop. Earlier desktop Node 20 TS loader and environment guard failures not evidence of invalid credentials; desktop migration remains separate.
- 16.08.02–.05 static TS/TSX, isolated mocked contracts, lint and noEmit PASS, no live request claim by installers.
- Initial validation STOP: four known markers (three category summaries, one home selection), despite successful build command. R1 anonymous real read-only POSTs `get_public_home_recipe_selection` and `get_public_category_summaries` both HTTP 200 / valid shape. R1 mocked exception propagation, lint, noEmit, production-mode TEST build and inspected build/server marker checks PASS.
- R1 20 guest GETs: six HTML 200, seven artwork 200 exact bytes, four guest 307 local redirects, three recovery-route 404 with flags disabled. Login recovery link absent in this mode. This is not real browser execution or authenticated runtime certification.


## 2026-12-21 — Phase 16.09 administration and native traffic TEST checkpoint

Entry checkpoint: `5e9d5ad47a10b8e1c2bde9c60f2c1f6fbc21dcd1`, branch `feat/recipe-interactions`. This dated record supersedes the earlier next-step instructions, not the historical evidence. Admin shell, scoped editorial integration and initial native pageview analytics are accepted by the operator in TEST, subject to the explicit documentation + checkpoint verification. No future checkpoint SHA presumed, no production release authorized, no automatic reconciliation of the historical main-action counter.

16.09.00 bounded admin diagnosis: 81 selected Git blobs, seven guest redirects, existing isolated food-catalog query/schema tests; no authenticated authorization proof by diagnostic script. 16.09.02 A shell: operator ADM-M01–M14 PASS (14/14 reported). B1 recipes/categories and B2 ingredient/comment pagination installed with lint/noEmit PASS; additive B2 migration reported applied in TEST, R1 sidebar contrast fixed. Operator approved the editorial appearance and later reported everything perfect; individual B1/B2 real write/role/RLS cases not independently certified. Do not equate scaffold/navigation items with implemented instrumentation.

16.09.03 A: traffic V1.0 static contracts, lint and noEmit PASS; operator verified exact SQL SHA-256 and executed the additive migration in CociHub-TEST. Screenshots show 6 then 18 registered public pageviews, source counts 4+2 then 16+2, observed recipe/category ranks, 7/30/90 ranges and both themes. P16-MET-01 recoverable React hydration error localized to two SVG titles; traffic chart R1 V1.1 uses one interpolated text child in each title, preserving the rest. Six installed React SSR markup cases, lint and noEmit PASS; operator reports browser correction and persistence successful. SQL privilege matrix matches all nine expected cells; transaction-local authenticated non-admin test returned PASS: user rejected by the read RPC; admin browser reads succeeded. Operator reports control of access works. These observations and SQL screenshots are manual evidence, not independent browser/security reruns or cumulative registry credit.

P16-PER-01 remains OPEN/DEFERRED; original P16-RPC-01 authenticated incident/root cause OPEN; raw dynamic recipe 404 HTML contract, real multipage (>24 real published recipes), actual Google OAuth/profile onboarding and production release gates remain open. No new build, full regression/load, direct REST authorization suite, distributed abuse protection, legal/privacy/consent determination, exhaustive editorial write/RLS or production validation certified by this checkpoint. No production migration/deployment, worker activation or legacy-key deactivation authorized.

### Scoped operator and technical evidence
- ADM-M01–M14: operator reports 14/14 center-of-control shell acceptance, including guest/nonadmin navigation rejection, themes, responsive and no simulated metrics. Not independent rerun.
- B1/B2/R1: isolated contracts + lint/noEmit and exact manifests PASS; operator visually accepts updated modules/sidebar, manual TEST B2 SQL success reported. Individual editing/moderation/authorization/write cases remain separate.
- MET-M01: light/dark visual observations; MET-M02: live capture observed 6 -> 18 pageviews; MET-M03: one recorded daily point represented; multi-day actual series pending; MET-M04: 7/30/90 selection screenshots; MET-M05: unavailable prior period rendered honestly, comparison with populated preceding period not live-certified; MET-M06: source sums consistent (internal/direct only); MET-M07/M08: ranks observed; MET-M09: admin exclusion demonstrated only by unchanged totals in period screenshots, controlled reload no-write confirmation not separately supplied; MET-M10: permission matrix and SQL non-admin read rejection screenshot, operator reports UI permissions work; MET-M11: persistence operator-reported; MET-M12: observed null gaps/no fabricated values. Do not claim 12/12 exhaustive certification.
- P16-MET-01: browser recoverable hydration error in 90-day chart; R1 V1.1 six real installed React SSR title cases PASS, operator reports browser resolution. Closed for observed TEST symptom only.
- Future release tests: populated prior period/multi-day, controlled collector exclusion, REST role and malformed/abuse tests, RLS/real multiuser, retention and load, production-mode build against TEST with experimental flags disabled, responsive/accessibility, privacy/consent and production configuration review. No new historical total credits inferred.


## 2026-12-21 — Phase 16.09.03 B–D: community, service health and administrative audit TEST acceptance

Entry checkpoint `8f4b4b7a6bc3e96ff1bea86aa0a93cc750077d8b`, branch `feat/recipe-interactions`. This record supersedes the earlier next-step proposal, not historical evidence. Community V1.0, service health V1.0 and administrative audit V1.0 have scoped operator acceptance in DEV/CociHub-TEST (`vvceibaxtpljppibrwyk`), with installed static contracts, lint and TypeScript noEmit PASS. Their cumulative implementation is exactly 15 unstaged paths before this documentation action (one modified admin page and 14 new paths). Three additive SQL files have been applied in TEST, not production. Eight living documents append this dated record; the new commit and push remain a separate explicit action. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This is scoped TEST acceptance, not full production, security, availability, privacy, load or regression certification. Preserve all earlier release gates and evidence, including P16-PER-01, the original P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding, authenticated workflows, responsive/accessibility, retention/abuse/privacy/consent, and production bucket/configuration/cutover/backup/worker verification. No build, worker activation, mail, production migration or deployment performed for this closure.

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


## 2026-12-21 — Phase 16.10: informational and legal design V1.0 acceptance

Entry checkpoint `7d2fc54c50db985f895f96cb984e20c0fcb38875` on `feat/recipe-interactions`. Scoped visual/functional DEV/TEST acceptance of the approved CH-MET-001 proposal/demo and local implementation. Operator supplied the successful 16.10 apply report (UTC 2026-12-21T20:26:14.787951+00:00) and subsequently confirmed “Todo está correcto :D” in chat following the local acceptance checklist. This is general operator acceptance; no individually itemized browser results or post-change screenshots/console were supplied with that confirmation. It is not independent certification. The exact eight implementation paths and original checkpoint are verified by the closure script. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the design scope only, not the substantive legal review or production approval. All existing release gates remain open, including P16-PER-01, original P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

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


## 2026-12-22 — Phase 16.11: responsive diagnosis and targeted accessibility V1.0 acceptance

Entry checkpoint `a4ed8f654e36aba28022e88785a7e71fbd8283fb` on `feat/recipe-interactions`. Scoped 16.11 DEV/TEST acceptance: representative responsive diagnosis followed by the approved 16.11.06 intervention under CH-MET-001. Operator supplied the successful apply report (UTC 2026-12-22T08:33:55.506138+00:00) and confirmed in chat, “las pruebas que me pediste estan hechas, funcionan bien”. The exact five implementation/test paths, prior 16-path checkpoint and private evidence are verified by the closure script. This is general operator acceptance of the requested manual checks, not independently observed browser/assistive-technology testing. This dated append supersedes the previous next-step proposal, not historical evidence. Separate explicit commit/push remains required. Do not invent a checkpoint SHA or increase the historical distinct-test counter automatically.

This closes the scoped responsive/accessibility design work only, not full accessibility, security, legal, performance or production certification. All prior release gates remain open, including P16-PER-01, historical P16-RPC-01 incident/root cause, raw dynamic recipe 404 HTML, true multipage data and genuinely empty catalogue, OAuth/onboarding/authenticated workflows, full responsive/accessibility, retention/abuse/privacy/consent, performance, production bucket/configuration/cutover/backup/worker verification and three failed outbox items (ten pending in the prior snapshot). No retries, worker activation or production authorization.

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

| Ledger item | Actual result | Evidence classification |
|---|---|---|
| Initial 30-file Node regression | 348/350 | STOP, retained |
| Targeted historical baseline / corrected | 22/24 / 24/24 | Isolated, actual execution |
| Corrected full Node suite | 350/350 | Isolated, repeated historic cases |
| Compiled B2 gate matrix / full suite | 37/37 / 387/387 | Mock/source gate contracts and actual Node execution |
| ESLint / TypeScript | PASS / PASS | Static tools, not runtime |
| Build old / new | 37/37 static, exit 0 both | TEST builds; 0 known diagnostic markers |
| HTTP old / final | 99/99 statuses both | Old STOP preserved + root re-evaluation; final qualified PASS, 5 observations |
| Browser original and R4 | 17/18 original operator reports + 9/9 FIN; ADM-03 scoped accepted on new build | Distinct execution sessions, not 27 independent accredited tests |
| SQL tests inventory | 9, not run during 16.12 | OPEN |
| Official historical accredited count | 911/911 (842 historical + 69 distinct) | Unchanged; traceability limitations retained |

FIN-01 public Home/catalogue/detail; FIN-02 normal sign-in/account; FIN-03 non-admin rejection both B2 paths; FIN-04 normal logout/admin sign-in; FIN-05 ingredients V1.1 search/filter/modal; FIN-06 comments V1.1 grouping/selection/filter; FIN-07 both themes; FIN-08 mobile admin/console; FIN-09 logout/private gate. All nine operator-reported PASS, not independently instrumented.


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

| Scope | Recorded result | Evidence class |
|---|---|---|
| 17.01.01 | static counts 31 JS test candidates / 9 SQL test candidates | Inventory, not execution |
| 17.01.02 | 14/14 historical files verified | Evidence integrity, not test rerun |
| 17.01.03 | 3/3 anonymous probes per retained session (6 total) | Actual bounded GET responses |
| RPC-01–08 | DEV and compiled 8/8 each as previously operator-reported | Manual; DEV rerun not separately itemized |
| A/B V1.0 attempt 1 | OFF 2/2, ON not reached | STOP retained |
| A/B V1.0 attempt 2 | OFF 2/2; ON first image 200, length check STOP | STOP retained |
| A/B V1.1 | OFF 2/2 503, ON 2/2 200 valid signatures and complete chunked framing | Two sampled published objects; four responses; not access-control certification |
| Visual IMG-01–04 | 4/4 PASS | Operator attestation, not automated decode |
| Accredited historical registry | 911/911 unchanged | No new credits or retroactive certification |

Visual labels separate from automated image object identifiers: IMG-01 Home featured, IMG-02 Home latest, IMG-03 catalogue recipe de prueba, IMG-04 catalogue recipe de auditoría. Do not map the two automated image IDs to titles: sample ordering is not a title mapping.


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

### Executed route checks

| Evidence | Actual outcome | Scope |
|---|---|---|
| 17.02.02.A OFF | 18/18 | G01–G18, anonymous only |
| 17.02.02.A-R1 ON | 18/18 | same G01–G18, anonymous only |
| OFF N01–N13 / A01–A09 | NOT RUN | operator submitted |
| ON N01–N13 / A01–A09 / V01–V06 | global acceptance with two visual exceptions; no individual statuses | operator statement only |
| Creation/import via AI | NOT RUN | not submitted; design deferred |
| SEC-03 through SEC-08 | OPEN / no new complete live suite | prior partial evidence retained |

No 911-criterion recertification, no test execution in documentary closure. No summing repeated route cases into distinct criteria.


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
