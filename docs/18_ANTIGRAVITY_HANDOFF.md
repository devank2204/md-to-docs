# Handoff: md.to.docs implementation takeover

**Prepared:** 19 December 2026  
**For:** Google Antigravity  
**Repository:** `devank2204/md-to-docs`  
**Working branch:** `docs/shareable-document-scope`  
**Purpose:** Continue the shareable-documents implementation without losing product decisions, implementation state or verification caveats.

---

## 1. Your role and operating rules

Take over implementation from the current state of the branch. Work directly in the repository.

Follow these rules:

1. Read this handoff, then read the linked scope and implementation documents before changing code.
2. Inspect the actual branch, working tree, latest commits and file contents. Do not assume this handoff is newer than the repository.
3. Keep work small and sequential. One bounded task at a time.
4. Do not ask the owner to verify after every tiny task. The owner intends to batch-verify the early tasks.
5. Do not claim tests/builds passed unless you actually ran them and captured the result.
6. Do not silently change the product scope, visual identity, typography, or mobile behavior.
7. Reuse existing code and dependencies before introducing new ones.
8. Do not merge, deploy, change production DNS, or connect production data unless explicitly authorized.
9. Never commit secrets, OAuth credentials, service-role keys, personal data or real user documents.
10. If a requirement is ambiguous or a provider decision is not supported by a spike, stop at the decision gate and report the evidence. Do not guess.

The owner prefers concise, direct updates with critical reasoning. Avoid motivational filler and unnecessary jargon. Do not use em dashes.

## 2. Read these files first

Treat these as the current product/implementation authority:

- `docs/15_SHAREABLE_DOCUMENTS_SCOPE.md`  
  Product scope, Level 1 boundaries, later phases, privacy and abuse requirements.
- `docs/16_IMPLEMENTATION_PLAN.md`  
  Ordered implementation tasks and acceptance checks.
- `docs/17_CLOUD_STORAGE_IDENTITY_CONTRACT.md`  
  Cloud identity, provider comparison, schema, quotas, failure behavior and technical-spike gate.
- `docs/WORKSTATE.md`  
  Recent task history and verification caveats.
- `DESIGN.md` and the active decision register under `docs/decisions/`  
  Preserve the established design identity and prior decisions.

If any of these conflict, identify the conflict before editing. Do not silently rewrite the product scope.

## 3. Product direction

md.to.docs is a Markdown-to-polished-document handoff product. It is not intended to become a general-purpose workspace or a Google Docs competitor.

### Level 1 creator flow

1. A person can paste, edit, convert, import and export Markdown without signing in.
2. When they explicitly choose **Save to cloud** or **Share**, ask them to sign in with Google.
3. Save a private cloud document.
4. Publishing is a separate explicit action that creates a read-only published snapshot.
5. The owner can manage the document and, later, extend or revoke its share link.

### Level 1 recipient flow

- Public share links are readable without an account.
- Recipients can read, copy, download supported formats and Remix to a separate local draft.
- A recipient only needs Google sign-in if they choose to save their remix to cloud.
- A shared link never grants permission to edit the creator's original document.

### Important product constraints

- No forced login on homepage, first paste, local save or public read.
- Local draft must survive OAuth, network, quota and cloud-write failures.
- Public links are read-only, unlisted and `noindex` by default.
- A link points to an immutable published revision, not a live mutable source.
- Expiry is independent of private-document retention.
- Default share expiry: 30 days, with 7/30/90-day choices.
- No comments, suggestions, notification centre or real-time collaboration in Level 1.
- No arbitrary five-document count limit. Local storage capacity is the real limit; cloud storage uses byte quotas.
- Never silently evict local documents.
- Do not send document content to analytics or logs.
- No server-side fetching of arbitrary URLs embedded in Markdown.
- Preserve the existing cream/dark/black design identity, typography and mobile workflow.

## 4. Current implementation state

The following tasks have code changes on the working branch, but their verification is not complete.

### Task 01: local-save failure visibility

Implemented:
- Added `apps/web/src/components/StorageStatus.tsx`.
- Reuses the existing `deviceStorageHealth` signal from `apps/web/src/utils/deviceStorage.ts`.
- Mounted in the workspace in `apps/web/src/App.tsx`.
- Warns when browser persistence fails; editing continues and the warning clears after a successful write.
- Added `tests/browser/storage-persistence.spec.ts`.

Not verified:
- Focused Playwright test.
- Web build.
- Quota-failure and successful-retry behavior in a real browser.

### Task 02: remove the five-document gate

Implemented:
- Removed count guards from `createDocument` and `duplicateDocument` in `apps/web/src/store/index.ts`.
- Removed the `CapacityDecision` import and mounted dialog from `apps/web/src/App.tsx`.
- Added `tests/browser/document-capacity.spec.ts`.

Compatibility note:
- Legacy `documentCapacity`, `pendingDocument`, `openPendingAnyway` and `resolveCapacity` state/actions remain in the store. They are no longer part of normal create/duplicate flows. Do not remove them without auditing persisted-state compatibility and every remaining usage.

Not verified:
- Create/import/duplicate beyond five.
- Switching and reload persistence.
- Existing users' persisted-state migration.
- Browser storage failure behavior.

### Task 03: Magic Paste initial cases

Implemented:
- Extended `packages/renderers/src/tableClipboard.ts` for bounded HTML-table and TSV detection.
- HTML parsing uses an inert `DOMParser` document; only cell text is serialized into Markdown.
- Integrated into desktop `DocumentEditor.tsx` and `MobileWorkspace.tsx`.
- Added compact conversion confirmation with custom Undo.
- Added unit tests in `packages/validation/tests/table-clipboard.test.ts`.

Current limits:
- 100 KB input.
- 100 rows.
- 30 columns.
- CSV with quoted delimiters/embedded newlines is deferred.
- No parser dependency was added.

Not verified:
- Google Sheets/Excel clipboard behavior in browser.
- Cursor/selection restoration.
- Native undo behavior.
- Mobile clipboard behavior.
- Large/malformed input behavior in browser.

### Task 04: JSON Compare navigation cleanup

Implemented:
- Removed JSON Compare from the primary desktop sidebar.
- Removed JSON Compare from shared `ToolsLinks` (footer, mobile Tools menu and empty-state logo menu).
- Removed JSON Compare from Markdown-to-HTML related-tool recommendations.
- Kept Text Compare visible.
- Kept `/json-compare/`, route metadata, implementation and the dedicated switcher between comparison pages.
- Updated navigation/SEO browser assertions.

The owner agreed with the principle: JSON Compare should not occupy primary navigation. Preserve the implementation and route. Do not add a permanent floating CTA now. A contextual or secondary discovery entry can be reconsidered later if there is evidence of user need.

Not verified:
- Navigation/SEO browser checks.
- Existing JSON Compare browser tests.
- Standalone JSON Compare route and comparison flow.

## 5. Task 05: current state and next action

Task 05 is **not cloud implementation**. Its contract has been drafted in:

`docs/17_CLOUD_STORAGE_IDENTITY_CONTRACT.md`

That document covers:
- Google as the only Level 1 identity provider.
- Stable owner identity based on provider subject/user ID, not email.
- Private document and immutable-version schema.
- Future share-link schema.
- 10 MiB provisional per-account quota and 1 MiB per document/version.
- Server-computed UTF-8 byte accounting and atomic quota enforcement.
- Required API behavior.
- OAuth, network, quota, database-write and concurrent-update failure semantics.
- RLS/owner authorization, secret handling, privacy and abuse requirements.
- A technical-spike decision gate.

### Provisional provider assessment

The contract recommends testing Supabase first because Google OAuth, Postgres and Row Level Security reduce custom authentication work. This is a recommendation, not a final provider decision.

The contract's pricing/limits snapshot is dated 18 December 2026. Re-check official current documentation before relying on any price or quota. In particular:
- Supabase Free projects pause after inactivity, which may make it unsuitable for a production availability promise.
- Supabase Pro was recorded as starting at $25/month at the time of the check.
- Cloudflare Workers + D1 + R2 remains a fallback, but requires more custom identity/session/authorization work.
- Do not add R2 for Markdown-only documents at this stage.

### Immediate next task: run a throwaway Supabase spike

Do not build product UI or connect production data yet.

The spike must prove:

1. Google OAuth works on localhost and the intended production callback domain.
2. Browser code receives only a normal user session. No service-role/admin credential is exposed to the browser bundle or network responses.
3. An authenticated user can create/read/update their own test row.
4. A second test user cannot read or mutate the first user's row, including direct API calls.
5. A server-side atomic quota check rejects an over-limit write, including concurrent attempts.
6. A failed/interrupted write is never shown as saved.
7. Deleting a test account removes/cascades its owned test data according to the intended policy.

Implementation rules for the spike:
- Use throwaway test data only.
- Keep it isolated from production.
- Do not enable unrestricted public sign-up.
- Do not commit secrets. Use local environment files ignored by Git and document variable names only.
- Inspect Supabase's current recommended Google OAuth flow and session storage behavior before coding.
- Prefer database RLS as a hard authorization boundary. Do not rely only on frontend checks.
- Implement quota accounting in a transaction/RPC or another genuinely atomic server-side mechanism. A client-side pre-check is not sufficient.
- Record setup steps, configuration, test identities, exact test commands, observed failures and current pricing/limits.
- If the spike fails or creates excessive operational complexity, compare the Cloudflare alternative before selecting a provider.

**Decision gate:** Do not mark Task 05 complete or start Task 06 until the spike evidence is recorded and the provider is explicitly selected.

## 6. Data and API rules for later implementation

Use the contract as the starting point, then refine only where the spike or implementation exposes a concrete issue.

Expected entities:
- Auth identity/user.
- Private document with owner, title, current Markdown, server-computed byte count and timestamps.
- Immutable document versions with monotonically increasing revision.
- Share link later, with a high-entropy raw token returned only at creation and only a token hash stored server-side.

Every owner operation must derive the owner from the authenticated server session. Never accept a browser-supplied `owner_id` as authorization.

Required private document operations, when Task 06 begins:
- Get current identity.
- List owner's documents without returning every Markdown body.
- Create document.
- Load document.
- Update document with revision/conflict check.
- Delete document and versions.
- Read quota usage.

Do not create a version for every keystroke. Version creation policy must be decided before Task 06 implementation.

## 7. Branch and commit context

Continue on:

`docs/shareable-document-scope`

The working branch was created for this implementation sequence. Do not switch to main or merge without authorization.

Known Task 02 commits:
- `b120b6bb6a0e479421f3712faebee7cc957a5bdf` store count guard removal
- `741f0de20fb80d6971d2402915b8a5d427cfe11d` remove capacity dialog from app shell
- `0f14cd35b0f30c0c65820ef0d63f73918559719d` browser test
- `5745417d674aeb1a9057bccea211ebe64b2c8cae` implementation plan
- `f9b67f0e50607062b4219c6e295b6b2d55aca95f` workstate

Known Task 04 commits:
- `1f936340f8d55da367dc5c0130bf101458f51c50` sidebar
- `7856f6ed0984846d5c490e0ca766b7c05b5aa739` shared ToolsLinks
- `827a59ab4e8efacbcc95f5018d2784b591e9b70f` landing recommendations
- `f000c9cc049847e8f17af4dcb87e31fd3cdd9367` SEO test
- `da92280aef21176adf72a7a89e5af533d6c03637` sidebar test
- `58561d7807554d495284a4f3c53e8d450b7c78c5` implementation plan
- `3acf4f6eeb3f4f13597e775d0d7cfb46120c42ff` workstate

Task 05 documentation commits:
- `68092791e7ae0d90b8dcdcc57d0fb3f6bf12c1cf` add cloud identity contract
- `e9cb55b53e730884c54d4c92da3aa8fa2ef26f90` update implementation plan
- `cbf98c6d8d14794b58972a2491294007e93b58c2` initial workstate update
- `7657f157c828d628ab683b763494719feb69f987` restore recent task history in workstate
- `521e314d6202811ff58d4e2db95335f5a4918c62` mark schema contract defined

These are reference SHAs from the prior implementation session. Verify the branch log rather than assuming all commits are at the current branch tip.

## 8. Batch verification requested by owner

The owner intends to batch-verify Tasks 01-04. Do not interrupt implementation after every task to request manual checks. Before the cloud feature is exposed to users, prepare one consolidated verification run covering:

- Task 01 storage failure warning and successful retry.
- Task 02 create/import/duplicate beyond five, switch/reload persistence and legacy state.
- Task 03 HTML table and TSV paste, ordinary text unchanged, Undo, cursor/selection and mobile behavior.
- Task 04 sidebar/footer/mobile menu absence of JSON Compare, Text Compare still present, JSON Compare route and workflow still functional.
- Production build and relevant unit/browser/SEO tests.

Report each test as passed, failed, skipped or not run. Do not turn a test that was not run into an assumed pass.

## 9. Definition of done for each next task

For every bounded task:
1. State the user outcome and falsifiable hypothesis.
2. Inspect the relevant code and existing tests.
3. List exact files and behavior in scope.
4. Implement the smallest complete change.
5. Add focused tests.
6. Run focused tests and relevant build/lint/browser checks when possible.
7. Inspect rendered UI when UI changes.
8. Update `docs/16_IMPLEMENTATION_PLAN.md` and `docs/WORKSTATE.md` with implementation and honest verification status.
9. Commit the task on the current branch.
10. Do not merge or deploy.

Do not bundle future features merely because they are adjacent.

---

## 10. First instruction to Antigravity

Start by inspecting the current branch and working tree, then read Sections 1-5 of this handoff plus the four authoritative documents listed above.

Then execute only the Supabase technical spike described in Section 5. Do not implement cloud document UI, public share links, comments, vanity URLs or production authentication yet.

When finished, report:
- whether the provider decision passed or failed;
- the exact test evidence for all seven spike checks;
- any security gaps or assumptions;
- the cost/availability implication;
- the smallest next implementation task.

If the spike cannot be safely completed without a user decision or external configuration, state the exact missing item and stop rather than inventing it.
