# Implementation Plan: Shareable Documents

**Status:** In progress on the working branch; not merged or released  
**Scope authority:** [Shareable Documents Product Scope](15_SHAREABLE_DOCUMENTS_SCOPE.md)  
**Working branch:** `docs/shareable-document-scope`  
**Execution rule:** One task at a time. Finish, test, review and record one task before starting the next.

## Product guardrails

1. Keep local Markdown conversion usable without login.
2. Build for developers and technical PMs who need to hand Markdown documents to other people.
3. A public link is read-only in Level 1. Recipients can read, copy, download and remix into a separate document.
4. Do not build comments, original-document editing, real-time collaboration or a notification centre in Level 1.
5. Preserve the existing cream/dark/black appearance, typography, preview and mobile workflow.
6. Reuse the compiler, renderers, table clipboard utilities, comparison engine and existing version history before adding dependencies.
7. No task is complete until the relevant test and failure path are checked. Do not claim tests ran when they did not.

## Repository facts that affect the order

- Local documents and snapshots are persisted by Zustand through `deviceStorage` to browser `localStorage`.
- The default `documentCapacity` is 5. Creation and duplication open a capacity decision once the count is reached. "Open anyway" raises the persisted capacity, so this is a soft gate rather than a hard five-document limit.
- `deviceStorage` is an injectable browser-storage adapter used by Zustand persistence. It catches read/write/remove failures, reports the failing operation and resolves `localStorage` lazily so server-side imports do not capture an unavailable global.
- `deviceStorageHealth` exposes a subscription, availability snapshot and last failed operation. `StorageStatus` uses this existing signal; do not add another save-status mechanism.
- Zustand persistence now uses schema version 1 and normalizes legacy document records, active-document state, snapshots and capacity during hydration.
- The current editor is a controlled textarea. `packages/renderers/src/tableClipboard.ts` already parses HTML table elements and serializes Markdown tables. The current paste handler places plain text into the editor; smart-paste detection is not present in that handler.
- `SupportDialog` currently copies a feedback draft to the clipboard. It does not submit feedback to a server.
- JSON Compare is a separate route. Keep its URL stable while reducing its prominence in the primary product experience.

## Execution order

Each numbered task is a separate small change. Do not combine adjacent tasks merely because they are related.

### Task 01 — Make local-save failures visible

**Status:** Implemented on the working branch; verification pending  
**Why first:** Removing the five-document gate before making storage failures visible can create documents that exist in memory but are not persisted. The user needs to know when local saving has stopped working.

**Allowed scope:**
- Audit existing `deviceStorageHealth` consumers.
- Reuse the current health signal; do not add a storage library.
- Add a compact, accessible, non-blocking save status in an existing appropriate workspace location.
- Show a warning only when persistence has actually failed. Do not claim a successful save when the browser write failed.
- Provide a clear recovery instruction such as freeing browser storage and retrying. Do not automatically evict documents or clear data.
- Clear the warning after a subsequent successful write.

**Acceptance checks:**
- [ ] Normal writes do not show a warning.
- [ ] Simulated `QuotaExceededError` shows the warning.
- [ ] Editing remains available while storage is unavailable.
- [ ] Existing documents and current in-memory text are not silently removed.
- [ ] A successful retry clears the warning.
- [ ] Keyboard and mobile layouts remain usable; protected identity and typography remain unchanged.

Added injectable adapter unit tests for normal reads/writes/removes, quota/security failures, unavailable storage and recovery. The web build and validation unit suite passed in CI. The focused browser regression is part of the current CI run.

**Changed files:** `apps/web/src/App.tsx`, `apps/web/src/components/StorageStatus.tsx`, `apps/web/src/utils/deviceStorage.ts`, `packages/validation/tests/device-storage.test.ts`, and `tests/browser/storage-persistence.spec.ts`.

**Out of scope:** Changing capacity, moving to IndexedDB, cloud save, sign-in, or redesigning the workspace.

### Task 02 — Remove the arbitrary local document-count gate

**Status:** Implemented on the working branch; batch verification pending

**Allowed scope:**
- [x] Remove the count checks from normal create and duplicate flows.
- [x] Remove the obsolete capacity decision dialog from the application shell.
- [ ] Verify create, import and duplicate beyond five documents in the browser.
- Preserve all existing local documents and snapshots during hydration/migration.
- Let actual browser persistence/storage availability be the constraint.
- Never silently evict documents. Keep explicit delete/recovery behavior safe.
- Retain safeguards for failed storage writes from Task 01.

**Acceptance checks:**
- [ ] Create, import and duplicate more than five documents without a count prompt.
- [ ] Switch between them and verify the correct current content.
- [ ] Reload and verify all documents that were successfully persisted.
- [ ] Simulated quota failure produces the Task 01 warning; no silent success state.
- [x] No document is automatically removed or truncated by this change.
- [ ] Existing users with persisted `documentCapacity` values migrate without losing data.

Added `tests/browser/document-capacity.spec.ts` for create/duplicate coverage. Not executed here; verify alongside Task 01 as requested.

**Out of scope:** Unlimited cloud storage. Local browser quotas remain finite.

### Task 03 — Magic Paste, first supported cases

**Status:** Implemented on the working branch; batch verification pending

**Implemented:**
- Added bounded HTML-table and TSV detection to the existing table clipboard module.
- Reuses `parseTableElement` and `serializeTableToMarkdown`; HTML is parsed in an inert DOMParser document and only cell text enters Markdown.
- Integrated conversion into desktop and mobile editor paste handlers. Non-table paste follows the browser's normal paste path.
- Added a compact inline confirmation with a custom Undo action.
- Added unit coverage for TSV, empty cells, ordinary prose, inconsistent columns and oversized input.

**Acceptance checks:**
- [ ] Google Sheets/Excel-style HTML table paste becomes a Markdown table.
- [ ] TSV rows/cells, including empty cells, remain correct.
- [ ] Plain prose and Markdown paste unchanged.
- [ ] Large/malformed input is bounded and does not freeze the editor.
- [ ] Pasted values are treated as text; no pasted HTML is executed.
- [ ] Cursor/selection and native undo behavior are verified in desktop and mobile browsers.

**Verification:** Unit and browser tests have been added, including desktop CSV conversion/Undo and mobile HTML-table extraction with inert markup. Execution remains pending. Native undo behavior still needs browser verification.

**Implemented in the follow-up:** bounded CSV parsing with quoted commas, escaped quotes and embedded newlines. Malformed quoting and inconsistent rows are rejected; no parser dependency added.

### Task 04 — Narrow the product navigation around Markdown documents

**Status:** Implemented on the working branch; verification pending

**Implemented:**
- Removed JSON Compare from the desktop workspace sidebar.
- Removed JSON Compare from shared ToolsLinks, which covers the footer, mobile Tools menu and empty-state logo menu.
- Removed JSON Compare from the Markdown-to-HTML related-tools recommendations.
- Kept Text Compare visible because Markdown revision comparison is adjacent to the core document workflow.
- Kept the JSON Compare route and its dedicated comparison-page switcher unchanged.
- Updated navigation regression assertions.

**Acceptance checks:**
- [ ] JSON Compare is absent from the primary sidebar, shared Tools menu and footer.
- [ ] Text Compare remains discoverable.
- [ ] Existing JSON Compare URL loads and its comparison workflow works.
- [ ] Dedicated comparison-page navigation between Text Compare and JSON Compare still works.
- [ ] No broken internal links or accidental route changes.

**Verification:** Not run here. Existing JSON comparison browser tests and the navigation/SEO checks remain part of batch verification.

### Task 11a — Dark-mode editor selection contrast

**Status:** Implemented on the working branch; browser verification pending

**Implemented:** Replaced the hardcoded light selection foreground/background and black caret with app-appearance-aware values. Cream keeps a restrained dark selection; Dark green and Black use light selection colors with stronger contrast. The caret follows the active app foreground. Document-paper theme tokens remain independent.

**Acceptance checks:**
- [ ] Editor selection is readable in Cream, Dark green and Black.
- [ ] Caret remains visible in all three app appearances.
- [ ] Document preview/export appearance and typography remain unchanged.

Added a focused Playwright regression assertion to `tests/browser/identity.spec.ts`. Not executed here.

### Task 05 — Cloud storage and Google identity contract

**Status:** Contract and provider-neutral TypeScript boundaries drafted; local database migration and pgTAP spike pass; provider decision pending

**Contract:** [Cloud Storage and Google Identity Contract](17_CLOUD_STORAGE_IDENTITY_CONTRACT.md). It defines the identity boundary, initial data model, quota semantics, API behavior, privacy/security rules and failure handling. Current provider comparison favors a Supabase proof of concept, but the provider is not final until the technical spike passes.

**Allowed scope:**
- [x] Compare current provider limits and draft a provider-neutral identity/data/security contract.
- [x] Run the local Supabase migration and pgTAP RLS/quota regression suite in CI (15 assertions pass). The separate two-session concurrency procedure remains manual.
- [ ] Verify Google OAuth on the intended production callback domain.
- [ ] Confirm the provider after the spike. Cloudflare Workers + D1 + R2 remains the fallback if Supabase's operational or cost constraints fail the gate.
- [x] Define user, document, version, quota and deletion schema.
- Implement Google sign-in only when a user chooses cloud save/share.
- Keep anonymous local conversion and public reading available.
- Enforce per-account byte quotas and per-document size limits server-side.

**Acceptance checks:**
- [x] Identity, schema, quota, privacy and failure contracts documented.
- [x] Provider-neutral cloud document and public-share repository interfaces drafted in `apps/web/src/cloud/`; no provider client or network calls are enabled.
- [ ] Google identity maps to one stable owner ID.
- No document content is sent to analytics.
- No cloud save is reported unless the database/object write succeeds.
- Account data can be exported/deleted according to the disclosed policy.
- Quota and auth failure leave the local draft intact.

### Task 06 — Save private cloud documents

**Status:** Planned

**Allowed scope:** Save/load/delete private documents, basic list, explicit save state and quota display. Do not add teams, comments or a broad settings page.

**Acceptance checks:** Auth required; owner-only access; correct save/load after a second device/browser; deletion behavior verified; storage quota enforced.

### Task 07 — Public read-only share links

**Status:** Planned

**Allowed scope:** Immutable published Markdown snapshot, high-entropy opaque token, safe public viewer, heading navigation, copy, supported downloads, and `noindex` default.

**Acceptance checks:** Recipient reads without login; unpublished/private content is never exposed; link token is not enumerable; unsafe HTML is neutralized; revision shown is the one actually published.

### Task 08 — Expiry, revoke and owner link management

**Status:** Planned

**Allowed scope:** 7/30/90-day expiry, default 30 days; extend without URL change; revoke immediately; useful expired/revoked page; simple owner list.

**Acceptance checks:** Expiry/revocation enforced on every read, including cache behavior; link expiry does not delete the private source document; only owner can extend or revoke.

### Task 09 — Remix a shared document

**Status:** Planned

**Allowed scope:** Copy published Markdown into a new local document. Prompt for login only when the recipient chooses to save the remix to cloud.

**Acceptance checks:** Original is unchanged; source attribution can be retained; Markdown remains editable; failed remix does not overwrite current work.

### Task 10 — Help and real feedback submission

**Status:** Planned

**Allowed scope:**
- Small floating Help entry point on desktop; move it to an existing accessible mobile surface where floating would obstruct editing.
- Short guides for paste, export, sharing/expiry, remix and version history.
- Feedback categories: bug, confusing workflow, idea; optional reply email.
- Early engineering-team microcopy: "Send feedback to Devank. Please keep it constructive. Devank does have a revoke-access button."
- Real protected submission endpoint with rate limits; truthful success only after server acceptance.

**Acceptance checks:** Feedback is delivered to the intended private destination; no document content is attached by default; input size, spam and abuse are controlled; keyboard/mobile access works.

### Task 11 — Performance and dark-selection fixes

**Status:** Planned; can be run as a separate bounded track before cloud work

**Allowed scope:** Capture production-like baseline first; fix the reported black/low-contrast source selection using semantic tokens; inspect and optimize one measured performance bottleneck per follow-up task.

**Acceptance checks:** Before/after trace on the same document/browser/device; typing stays correct; native copy works; selection/search/correspondence highlights remain distinguishable; reduced motion is respected.

### Task 12 — Motion polish

**Status:** Deferred

Test a short pixel-dissolve only after a confirmed successful delete. It is not a loading indicator. Provide Undo where possible, respect reduced motion, keep the animation local and do not add a dependency for one effect.

## Phase 2 — Review

Start only after Level 1 usage shows that readers need feedback attached to specific passages.

- Authenticated comments anchored to a published revision and text range.
- Owner replies, resolve/delete.
- Simple in-app notification count/list.
- Email alerts only if users request them.
- Optional custom vanity URLs after opaque links are stable.

No direct editing of the original document.

## Phase 3 — Controlled collaboration

Start only after review usage demonstrates demand.

- Suggested passage replacements.
- Owner accepts/rejects suggestions.
- Accepted changes create a new version.
- Reuse the existing diff/reconciliation machinery where possible.
- Team workflows only after individual ownership and sharing are reliable.

Real-time collaborative editing remains a separate product decision.

## Working protocol

For every task:
1. State one user outcome and one falsifiable hypothesis.
2. Identify the exact files to touch and the behaviors to preserve.
3. Add/fix focused tests.
4. Implement only that task.
5. Run the focused tests, then relevant build/lint/browser checks.
6. Inspect the actual rendered behavior where UI changed.
7. Record baseline, change, evidence, failures and disposition in `docs/WORKSTATE.md`.
8. Stop. Do not begin the next task until the current one is reviewed.

No deployment, merge, broad refactor or Phase 2/3 work is implied by this plan.

**Local spike scaffold (2026-12-19):** Added Supabase local config, an initial RLS-protected document/quota migration and a manual two-user acceptance runbook. This is not a provider decision and has not been executed against a running Supabase instance. Google OAuth is disabled by default; production callback validation remains blocked on project credentials. Added pgTAP regression coverage, a provider-neutral cloud API contract, root local DB command shortcuts, and a single owner setup checklist. None of the database tests has been executed yet.
