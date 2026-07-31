# Preventive Review Pattern Library

Status: active baseline  
Jira delivery: KAN-294  
Pre-development test: KAN-295  
Confluence: https://wolfprojects.atlassian.net/wiki/spaces/KAN/pages/56885255/Preventive+Review+Pattern+Library

## Purpose

Use this library before implementation and before accepting a green CI result. Configured CI proves only that configured checks passed; it does not prove that the correct negative, race, restart, lifecycle, authority, recovery, or evidence tests exist.

For every code-changing Jira issue:

1. identify the relevant change characteristics;
2. select the applicable `PRP-*` patterns;
3. record selected patterns and mandatory fixtures in the pre-development Test issue;
4. implement the prevention rule, not only the observed example fix;
5. run focused and full regression validation;
6. compare final evidence with the exact reviewed head.

Selection must be proportional. Do not attach every pattern to every issue.

## Pattern index

| ID | Pattern | Typical triggers |
|---|---|---|
| PRP-001 | Concurrent idempotency across independent writers | shared DB, upsert, classify, create |
| PRP-002 | One atomic winner for claim plus side effect | start, provision, spawn, enqueue |
| PRP-003 | Durable identity is unique and contract-bound | run, engagement, employee, link, generation |
| PRP-004 | Single semantic owner | scheduler, writer, lifecycle, canonical link |
| PRP-005 | Ownership retained until verified cleanup | stop, cancel, shutdown, worktree/process cleanup |
| PRP-006 | Revalidate after every await | stop/cancel, stale UI, version/context checks |
| PRP-007 | Startup/fallback/recovery fails closed | managed runtime, executable/provider fallback, reload |
| PRP-008 | Authoritative config cannot be overridden | project, repository, employee, policy, lifecycle |
| PRP-009 | Same-actor repair differs from self-review | workflow handoff, separation of duties |
| PRP-010 | Exact payload visibility and no indirect execution bypass | approval, launch, typing, protected action |
| PRP-011 | Save/load/restart creates no duplicate side effect | persistent queue, intent, run, external write |
| PRP-012 | Exact scoped evidence correlation | network, project, run, target, time window |
| PRP-013 | Immutable evidence with bounded reconciliation | completed tests, audit records, trace links |
| PRP-014 | Evidence matches exact final head | PR evidence, Jira status, CI links, test totals |
| PRP-015 | CI is portable and executes the intended gate | browser/binary/cache/OS/secret dependencies |
| PRP-016 | Intermediate mutation is not the postcondition | proposal, queue, spawn, blueprint, HTTP success |

## PRP-001 — Concurrent idempotency must work across independent writers

**Trigger:** a durable create, upsert, classify, or publish operation can be called by multiple processes, connections, service instances, or store objects.

**Observed failure:** sequential tests through one SQLite store passed, while two writers could both observe absence, race on insert, and turn the uniqueness conflict into an application error.

**Prevention rule:** the durable store owns idempotency. Use an atomic insert/upsert or transaction, then re-read the canonical record after a uniqueness conflict. Return the same record for the same contract and reject only a genuinely different contract.

**Mandatory fixtures:**

- two independent store instances against one database;
- a barrier that forces both callers through the competing path;
- both callers receive the same canonical identity and payload;
- a changed contract under the same key fails explicitly;
- no duplicate event or trajectory mutation.

**Historical source:** ADF-55 / AI Developer Factory PR #11; Jira-Confluence canonical link convergence.

## PRP-002 — Claim/provision/start operations require one atomic winner

**Trigger:** a state claim is followed by a non-idempotent workspace creation, process spawn, queue insertion, or external write.

**Observed failure:** concurrent `start_run()` calls could both receive the running state and both provision the same logical run.

**Prevention rule:** the claim returns a unique winner token, lease, transition result, or affected-row proof. Only the winner performs the side effect. Losers return the canonical state without provisioning.

**Mandatory fixtures:**

- same logical operation started concurrently through separate service/store instances;
- counting adapter proves exactly one provision/spawn/write;
- retry returns the existing state;
- winner failure has explicit compensation or recoverable ownership.

**Historical source:** ADF-58 / AI Developer Factory PR #13; RimWorld shared-controller submission suppression.

## PRP-003 — Durable identities are unique and contract-bound

**Trigger:** runs, Engagements, Employees, projects, links, generations, jobs, or intents claim durable identity.

**Observed failure:** `run_id` was unique while `engagement_id` could be reused for a different ownership contract. URL-based remote-link identity allowed equivalent duplicates.

**Prevention rule:** every one-to-one identity requires a durable uniqueness constraint and contract comparison. Prefer immutable system IDs over mutable names or URLs.

**Mandatory fixtures:**

- duplicate identity with identical contract returns the canonical record;
- duplicate identity with different owner/scope/version fails;
- legacy aliases cannot create a second canonical object;
- identity survives restart and serialization.

**Historical source:** ADF-58; canonical Jira-Confluence page identity ADR.

## PRP-004 — Exactly one component owns each mutation or lifecycle authority

**Trigger:** multiple modules can schedule, mutate, write canonical links, create Test generations, retry, arbitrate resources, or transition lifecycle state.

**Observed failure:** duplicate writers and parallel controllers created inconsistent roles, duplicated evidence, competing schedulers, and ambiguous ownership.

**Prevention rule:** name one semantic owner. Every other entry point delegates. Add architecture fitness tests that fail if bypass writers, schedulers, executors, lock tables, or lifecycle owners reappear.

**Mandatory fixtures:**

- every public entry point delegates to the same owner;
- no second production authority exists;
- conflict and retry semantics are identical through all entry points;
- rollback never activates two owners simultaneously.

**Historical source:** Jira Delivery single-owner Story Test planning; canonical link service; RimWorld ADR-0027.

## PRP-005 — Retain process or resource ownership until cleanup is verified

**Trigger:** stop, cancel, shutdown, remove, rollback, worktree cleanup, reservation release, or process-tree termination.

**Observed failure:** a supervisor cleared its child reference before termination succeeded, so a later retry lost the authoritative PID and could leave a sidecar and port alive.

**Prevention rule:** clear ownership only after verified natural exit or successful bounded cleanup. Cleanup failure retains the exact owned identity and a retryable failure state.

**Mandatory fixtures:**

- first cleanup attempt fails while ownership remains intact;
- second attempt targets the same identity and succeeds;
- absence is verified rather than inferred from command exit;
- application exit stays blocked while cleanup is pending;
- every terminal state releases every owned resource.

**Historical source:** AI Developer Factory PR #5 Electron control-plane supervision review.

## PRP-006 — Re-check cancellation and staleness after every awaited boundary

**Trigger:** an operation checks stop/cancel, context, version, authorization, or ownership, then awaits health, I/O, a timer, model work, or network work before acting.

**Observed failure:** shutdown could begin during an awaited health check and the stale continuation could still spawn. Computer-use actions could execute old coordinates after the desktop changed.

**Prevention rule:** treat each await as a possible state-change boundary. Revalidate stop/cancel, ownership, version, authority, and context fingerprint immediately before the irreversible action.

**Mandatory fixtures:**

- stop/cancel injected during the awaited step;
- stale continuation performs zero side effects;
- context/version mismatch triggers replan or explicit failure;
- repeated instability reaches bounded human handoff rather than infinite retry.

**Historical source:** ADF Electron shutdown race; MILO-338 fresh-context remediation.

## PRP-007 — Startup, fallback, and recovery fail closed and visibly

**Trigger:** managed runtime startup, executable/provider fallback, crash restart, save/load recovery, or state reconstruction.

**Observed failure:** startup rejection was unhandled; restart could use a different candidate than the executable that succeeded; recovery could guess ownership.

**Prevention rule:** persist the successful candidate and exact ownership. Catch rejection at the product boundary and expose unavailable/failed state. Never silently expand to cloud, broader permissions, another identity, or guessed state.

**Mandatory fixtures:**

- first candidate fails and second succeeds; restart reuses the successful candidate;
- startup cleanup failure is caught and operator-visible;
- fallback preserves identity, permissions, and scope;
- ambiguous recovery terminates explicitly and releases ownership;
- restart and retry budgets are bounded.

**Historical source:** ADF PR #5; AI Gaming Companion ADR-004; RimWorld reliability policy.

## PRP-008 — Authoritative configuration cannot be overridden by caller payloads

**Trigger:** a request carries an authoritative project/Employee/policy identity plus caller-supplied repository, workspace, role, runtime, permissions, version, or lifecycle fields.

**Observed failure:** a task attributed to Project A could provision a caller-selected repository. A run could name an arbitrary or nonexistent Employee.

**Prevention rule:** derive authoritative values from the owning aggregate or reject an exact mismatch. Inactive owners reject new work. API convenience cannot bypass monotonic version or policy checks.

**Mandatory fixtures:**

- repository/workspace mismatch is rejected before provisioning;
- cross-project reference is rejected;
- inactive/archived owner rejects new work;
- wrong or missing Employee version/role fails before invocation;
- API version regression fails even when the key is unique.

**Historical source:** ADF-57 / PR #12; ADF-58 / PR #13.

## PRP-009 — Distinguish same-actor repair from self-review or self-approval

**Trigger:** separation-of-duties logic compares source and target identity.

**Observed failure:** a universal different-Employee rule blocked the valid Developer to same Developer Repair path.

**Prevention rule:** require independent identity at review, approval, promotion, and other independent-judgment boundaries. Same-owner repair or continuation remains valid unless product policy explicitly forbids it.

**Mandatory fixtures:**

- Developer failure to same Developer repair to Tester to Reviewer succeeds;
- Developer cannot review or approve its own work;
- repair rules are explicit rather than inferred;
- handoff records exact source/target identity, version, and phase.

**Historical source:** ADF-54 / PR #10.

## PRP-010 — Exact payload visibility and indirect execution bypass prevention

**Trigger:** approval, protected action handoff, app launch, command execution, typed content, deletion, send/publish, payment, or installation.

**Observed failure:** approval text concealed typed content and arguments. `launch-app` accepted command interpreters and became an indirect shell path.

**Prevention rule:** display the exact bounded payload and resolved identity. Validate before and after resolution. Block command interpreters, script hosts, and equivalent indirect execution surfaces from lower-risk action types.

**Mandatory fixtures:**

- exact escaped text and every argument are visible;
- executable identity change invalidates trust;
- shell and script-host aliases are blocked before and after resolution;
- protected action produces human handoff with zero driver calls;
- secrets are excluded from durable evidence.

**Historical source:** MILO-338 computer-use remediation.

## PRP-011 — Save/load/restart must not duplicate side effects

**Trigger:** persistent queues, intents, runs, workspaces, processes, game objects, or external writes survive restart.

**Observed failure class:** reload can replay pending work, create a second proposal/object/job, reset deadlines, or reconstruct ownership by guessing.

**Prevention rule:** persist stable identity, full correlation, absolute deadlines, attempt state, and authoritative ownership. Recovery adopts verified work or fails explicitly; it does not resubmit blindly.

**Mandatory fixtures:**

- restart in every active lifecycle state;
- no duplicate queue entry, workspace, process, object, action, or write;
- deadlines do not silently extend;
- malformed/conflicting state fails closed and cleans up;
- repeated recovery is idempotent.

**Historical source:** RimWorld ADR-0020 and ADR-0027; ADF run recovery.

## PRP-012 — Correlate decisions to the exact scoped evidence

**Trigger:** a decision concerns one network, project, tenant, run, target, window, repository, Employee, or time interval while broader aggregate data also exists.

**Observed failure:** colony-wide battery count suppressed storage need on the selected power network. Global or stale evidence can satisfy the wrong object.

**Prevention rule:** persist and validate the complete scoped correlation tuple. Broad aggregates may inform discovery but cannot prove the scoped postcondition.

**Mandatory fixtures:**

- unrelated global object does not satisfy selected-scope need;
- evidence pins stable owner/target/anchor/version and observation time;
- stale or missing correlation produces no claim;
- serialization and reload preserve the tuple;
- postcondition verifies the same selected object.

**Historical source:** RIM-250 selected-network remediation; MILO fresh context; ADF project/run isolation.

## PRP-013 — Immutable evidence permits only bounded derived reconciliation

**Trigger:** completed Test generations, audit records, delivery evidence, or historical trajectories need a missing link or derived metadata.

**Observed failure:** a new semantic generation for a link-only correction duplicates unchanged evidence; broad repair rewrites audit history.

**Prevention rule:** keep semantic content, identity, fingerprint, state, and topology immutable. Permit only an explicitly bounded idempotent reconciliation through the canonical owner, followed by readback verification.

**Mandatory fixtures:**

- metadata-only repair creates no new generation;
- invalid/ambiguous candidates fail closed without damaging unrelated work;
- repeated reconciliation is idempotent;
- unknown legacy data is preserved;
- canonical post-write readback proves the result.

**Historical source:** single-owner Story Test planning ADR; canonical link ADR.

## PRP-014 — Evidence must describe the exact final reviewed head

**Trigger:** a PR adds evidence files, CI links, Jira states, test totals, or review verdicts.

**Observed failure:** evidence on final PR heads still said `PR pending`, used earlier heads, or named older CI and Jira state.

**Prevention rule:** evidence publication is part of the implementation head. Before review, compare repository evidence, PR metadata, Jira status, CI run, and exact commit. Stale positive claims are blocking traceability defects.

**Mandatory checks:**

- evidence names the exact final base and head;
- PR, Jira state, CI, totals, and limitations match current reality;
- post-write objects are re-read;
- rejected heads remain explicitly rejected;
- green CI cannot validate evidence describing another head.

**Historical source:** ADF PR #10–#13; ADF PR #5 evidence correction; Jira Delivery verification rules.

## PRP-015 — CI must be portable and must execute the intended gate

**Trigger:** tests depend on browsers, binaries, local caches, credentials, installed models, OS-specific behavior, or conditional steps.

**Observed failure:** local Playwright tests passed because Chromium was already installed while clean hosted CI failed. Other workflows skipped real packaged or OS-specific lifecycle behavior.

**Prevention rule:** name environment dependencies. Provision them deterministically or test through an injected seam when the dependency is not the subject. Confirm required steps actually ran.

**Mandatory fixtures/checks:**

- clean environment without hidden local dependency;
- OS-specific and packaged checks for OS/package-specific behavior;
- step summaries prove install, compile/typecheck, tests, smoke, and evidence checks ran;
- target-machine tests are not misrepresented as CI proof;
- deterministic PR gates avoid unplanned network or secret dependencies.

**Historical source:** KAN-291; ADF packaged Electron validation; AIGC target-machine gate.

## PRP-016 — Intermediate mutation is not the domain postcondition

**Trigger:** proposal accepted, queue entry created, process spawned, blueprint placed, job assigned, API returned success, or metadata write completed.

**Observed failure class:** the system reports success at an intermediate mutation while the real outcome is rejected later, disconnected, unverified, or incompletely cleaned.

**Prevention rule:** define the real postcondition and correlate later evidence. Intermediate states are progress only. Success requires independent verification of the intended outcome.

**Mandatory fixtures:**

- accepted proposal followed by failed execution is not success;
- later evidence verifies the exact target and state;
- timeout has an explicit terminal reason;
- cleanup occurs for every terminal outcome;
- transport success alone never proves domain success.

**Historical source:** RimWorld medical/construction lifecycle; ADF cleanup; Jira post-write verification.

## Mandatory selection record

Each code-changing pre-development Test issue should contain a human-readable and machine-searchable block equivalent to:

```yaml
preventive_review_patterns:
  selected:
    - PRP-001
    - PRP-008
  selection_reason:
    PRP-001: shared SQLite create is callable by multiple service instances
    PRP-008: API payload contains project-scoped repository information
  mandatory_fixtures:
    - two independent SQLite stores race on the same key
    - caller repository mismatch is rejected before provisioning
  not_selected:
    PRP-005: no owned process or cleanup lifecycle in this change
```

## Review acceptance

A review can pass only when:

- configured CI is green and required steps actually ran;
- applicable patterns were selected;
- each selected pattern has focused positive and negative/race/lifecycle coverage;
- authority cannot be bypassed by caller-controlled values;
- idempotency is proven at the real durability boundary;
- ownership survives failure until verified release;
- recovery is deterministic and side-effect safe;
- evidence describes the exact final head and current Jira/PR state;
- unresolved patterns are blockers and are not waived by green CI.

## Maintenance

When review finds a new reusable defect:

1. record the finding on the affected PR and Jira issue;
2. fix and validate the implementation;
3. map the root cause to an existing pattern;
4. extend an existing pattern when the prevention rule is the same;
5. add a new pattern only for a distinct prevention/test rule;
6. update this reference, Confluence, and the quality-control skill in one traceable slice;
7. preserve links to the original source and remediation evidence.
