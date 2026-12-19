## Shareable documents implementation · Task 04 · 2026-12-18

Implemented primary navigation cleanup:
- Removed JSON Compare from `WorkspaceSidebar`.
- Removed JSON Compare from shared `ToolsLinks`, covering the site footer, mobile Tools menu and empty-state logo menu.
- Removed JSON Compare from Markdown-to-HTML related-tool recommendations.
- Kept Text Compare visible.
- Kept `/json-compare/`, route metadata and the dedicated comparison-page switcher unchanged.
- Updated navigation regression assertions.

Verification: **not run here**. Batch verification still needs the navigation/SEO checks and existing JSON comparison browser tests. No route deletion, redirect or JSON comparison engine change.

## Shareable documents implementation · Task 03 · 2026-12-18

Implemented first-case Magic Paste:
- Added bounded HTML-table and TSV detection to `packages/renderers/src/tableClipboard.ts`.
- HTML is parsed in an inert DOMParser document; only extracted cell text enters Markdown.
- Integrated conversion into desktop and mobile editor paste handlers with a compact confirmation and custom Undo.
- Added unit coverage for TSV, empty cells, ordinary prose, inconsistent columns and oversized input.

Limits: 100 KB input, 100 rows and 30 columns. CSV support was added in a follow-up on 2026-12-19, including quoted delimiters and embedded newlines. Browser/build verification was not run here; cursor/selection, native undo and mobile clipboard behavior remain pending.

## Shareable documents implementation · Task 02 · 2026-12-18

Removed count guards from normal create and duplicate flows and unmounted the capacity decision dialog. Kept legacy persisted capacity fields/actions for backward compatibility pending a usage/migration audit. Added `tests/browser/document-capacity.spec.ts` for creating seven documents and duplicating an eighth.

Verification: **not run here**. User requested batching early verification. Task 01/02 browser tests and build remain pending. No automatic document deletion or truncation was added.

## Shareable documents implementation · Task 01 · 2026-12-18

Added `StorageStatus`, subscribing to the existing `deviceStorageHealth` signal, and mounted the warning only in the editor workspace. A failed browser write warns that the in-memory draft may be lost on refresh/close; it recommends exporting Markdown, freeing browser storage and retrying with a small edit. A successful subsequent write clears the warning. Added `tests/browser/storage-persistence.spec.ts`.

Verification: **not run here**. Focused Playwright test and `pnpm --filter web build` remain required. No deployment or merge performed.

## App appearance selection contrast · 2026-12-19

Updated global text selection and input caret colors to follow the app appearance tokens. Dark green and Black now use light selection colors and a light caret; Cream retains its subdued dark selection. Document-paper tokens remain independent. Added an appearance regression test in `tests/browser/identity.spec.ts`.

Verification: **not run here**. Playwright identity test and web build remain pending.

## Shareable documents implementation · Task 05 contract · 2026-12-18

Drafted [Cloud Storage and Google Identity Contract](17_CLOUD_STORAGE_IDENTITY_CONTRACT.md):
- Preserves anonymous local editing/conversion and anonymous public reading.
- Defines Google sign-in only at the explicit cloud save/share boundary.
- Defines owner identity, private document/version schema, future immutable share-link schema, byte quotas, API behavior, failure semantics and security requirements.
- Compares current Supabase and Cloudflare limits.
- Recommends a Supabase proof of concept first because managed Google OAuth, Postgres and RLS reduce custom auth work. The free tier pauses after one week of inactivity, so it is not a production availability commitment. Pro currently starts at $25/month.
- Defers R2 because current Markdown-only documents fit the existing 1 MB input ceiling and proposed 10 MiB account quota.
- Provider decision remains provisional pending a technical spike. No credentials, provider project, auth UI, database schema or production data were created.

Verification: public provider documentation was checked on 18 December 2026. The technical spike has not been run. Next gate: verify Google OAuth callbacks, cross-user isolation, atomic quota enforcement and failed-write behavior before selecting the provider.

## Magic Paste · bounded CSV support · 2026-12-19

Extended clipboard table detection to parse bounded CSV in addition to HTML tables and TSV:
- Supports quoted commas, doubled quotes and embedded CRLF/LF newlines.
- Rejects malformed quoting, inconsistent column counts and inputs outside the existing 100 KB / 100-row / 30-column limits.
- Keeps HTML and TSV detection precedence and adds no dependency.
- Added unit coverage for quoted fields, embedded newlines, malformed quoting, inconsistent rows and prose rejection.

Verification: **not run here**. Validation unit tests and web build remain pending; browser paste/cursor/undo behavior remains part of the existing batch verification.

## Supabase local spike scaffold · 2026-12-19

Added a local-only Supabase starting point:
- supabase/config.toml with Google OAuth disabled by default.
- Initial migration for owner-scoped documents and quota rows, RLS, server-derived ownership, RPC-only writes, per-account save serialization, UTF-8 byte accounting, optimistic update conflicts and account-deletion cascades.
- docs/19_SUPABASE_LOCAL_SPIKE.md with local setup and two-user/quota/security acceptance checks.

This is preparatory scaffolding, not proof that Supabase passes the spike and not a final provider selection. No credentials, frontend auth UI, production project or production data were added.

Verification: **not run**. Supabase CLI/Docker were not available through this repository-editing session. SQL syntax, RLS behavior, concurrency and cascade behavior must be tested locally. Google OAuth remains disabled until a project/client is configured.

## Supabase spike preparation · pgTAP, API contract and env template · 2026-12-19

Added:
- supabase/tests/cloud_documents.test.sql: two-user RLS isolation, owner-only delete/update, quota rejection and direct-write denial.
- .env.example: local browser URL/anon-key placeholders and optional OAuth variable names; no secrets.
- docs/20_CLOUD_DOCUMENT_API_CONTRACT.md: provider-neutral identity boundary, list/load/save/delete/quota operations, save failure semantics, payload behavior and explicit version-history decision gate.
- Updated changed-row timestamps to use clock_timestamp(), avoiding transaction-start timestamp reuse when a request waits on an account lock.

Verification: **not run**. pgTAP tests require local Supabase/Docker and must be executed before trusting the migration. Google OAuth and provider approval remain blocked on owner setup and test evidence.

## Cloud database test harness and local setup ergonomics · 2026-12-19

- Added root pnpm shortcuts: db:start, db:reset, db:test and db:stop.
- Added apps/web/.env.example so the Vite environment template sits inside Vite's default app root; it contains only local URL/key placeholders.
- Updated .gitignore to keep that nested template tracked while continuing to ignore real .env files.
- Expanded the local spike runbook with exact command order and automated-vs-manual test boundaries.

Verification: commands were not executed in this environment. Supabase CLI and Docker are still required. The branch remains isolated and is not deployed.

## Owner intervention separated from implementation work · 2026-12-19

Added docs/21_OWNER_SETUP_CHECKLIST.md to isolate the steps that need the owner's machine, credentials or decisions:
- Local Docker/Supabase CLI run and pgTAP execution.
- Provider/version-retention/quota decisions after test evidence exists.
- Optional Google OAuth client setup after the database proof.
- Explicit frontend integration approval.

No secrets are requested or stored. OAuth is optional for the local database proof. Frontend cloud sync remains intentionally unimplemented until the listed gates are closed.

## Database CI gate · 2026-12-19

Added a dedicated Ubuntu CI job to install the Supabase CLI, start the local stack, apply migrations, run pgTAP tests and stop the stack even on failure. It uses no hosted project or secrets.

Verification: workflow has not run from this branch. Existing CI branch filters mean it will execute when the branch is included in a matching PR/push event; no deployment or merge was triggered.

## Concurrent quota acceptance procedure · 2026-12-19

Expanded the local spike runbook with a deterministic two-psql-session test. It holds the first transaction open, starts a second save against the same account quota row, then verifies the second save is rejected after the first commits. This remains a manual gate because pgTAP's ordinary single-connection suite cannot prove lock behavior.

## Magic Paste browser regression coverage · 2026-12-19

Added Playwright coverage for desktop CSV clipboard paste, Markdown output and custom Undo, plus mobile HTML-table extraction with a check that pasted markup remains plain text.

Verification: browser suite is queued in GitHub Actions. These tests have not yet been observed passing.

CI trigger note: the working branch is validated through the existing pull-request event. A branch-specific push trigger was removed because push and pull-request events share the same concurrency group and can cancel each other's runs.

## CI regression fixes · 2026-12-19

The first completed validation-test log exposed two assertion issues:
- The new empty-cell TSV test expected an unpadded `|  |` fragment, but the Markdown serializer pads cells to the computed column width. Updated the assertion to match the serialized rows while still proving both empty-cell positions survive.
- An existing technical SEO test looked for a top-level JSON-LD `url`, while the implementation correctly stores the WebApplication node inside `@graph`. Updated the test to assert the app node's canonical URL.

The CSV parser tests themselves passed. Re-run required to confirm both assertion fixes.

CI concurrency is now scoped by event type as well as branch. A push run cannot cancel the corresponding pull-request validation run; newer runs of the same event/branch still supersede older ones.

Database CI adjustment: the first Supabase job could not resolve `latest` because the setup action hit GitHub's unauthenticated release API rate limit. Pinned the setup action to v3 with the maintained `v2.stable` CLI channel and guarded cleanup so it only invokes the CLI if installation succeeded. This keeps the local-only commands on the stable v2 line while avoiding the release lookup.

## Local storage adapter boundary · 2026-12-19

- Extracted the browser key/value adapter into an injectable factory while preserving the existing Zustand storage contract and storage-health UI.
- Added operation-level failure reporting (read/write/remove) without throwing into editor state updates.
- Added tests for read/write/remove, quota/security failures, unavailable storage and recovery after a failed write.
- Updated the warning text so a blocked read is not incorrectly described as a full storage quota.

Verification: pending CI. The pgTAP rerun also includes the fixture permission correction (authenticated now has SELECT and INSERT on its temporary fixture).

## Versioned local workspace hydration · 2026-12-19

- Added a versioned Zustand persistence schema (version 1) with a migration path from the existing unversioned store.
- Added normalization for malformed document entries, duplicate IDs, stale active-document IDs, missing document lists, snapshots and capacity.
- Preserves a recoverable top-level Markdown draft when legacy document metadata is missing or inconsistent.
- Added five unit tests for legacy recovery, malformed/duplicate records, stale active IDs, snapshot normalization and corrupted persisted values.

Verification: pending CI. No storage key was renamed and no user data is intentionally discarded.

## Workspace hydration edge cases and remote contract · 2026-12-19

- Tightened migration precedence: an explicitly empty draft is preserved when its active document is valid; if the active ID is stale, a non-empty editor draft is still preserved and attached to the fallback document; an empty draft with a stale ID falls back to the first valid document's content.
- Added three Playwright hydration cases for legacy recovery, intentional empty drafts and stale active IDs. These join the unit-level normalization tests.
- Added `apps/web/src/cloud/documentRepository.ts`: provider-neutral TypeScript contract for identity, paginated metadata listing, loading, optimistic create/update, delete, quota and typed errors.
- Deliberately did not add a second local document repository. Zustand remains the single local source of truth; the remote repository will be an independent adapter once provider approval is complete.

CI checkpoint on the preceding tested commit: web build/prerender, validation unit tests, fidelity tests, lint and all 15 Supabase pgTAP assertions passed. Desktop/mobile browser regression jobs were still running when this note was prepared. The newest migration edge cases and browser hydration tests are queued for the next CI run.

## Share contract and final hydration normalization · 2026-12-19

- Added `apps/web/src/cloud/shareRepository.ts` with immutable publish/read, owner link listing, expiry extension and revocation operations. Public reads have explicit available/expired/revoked/not-found outcomes.
- Added owner-only decision checklist for share snapshot quota accounting, source-document deletion behavior, republishing semantics and lost-link recovery. These are intentionally not decided in code.
- Tightened migration title handling: when hydration replaces active document content with the recovered editor draft, non-custom titles are re-derived from Markdown; custom titles are preserved.
- The current CI run for commit `4578cac` passed SEO gate, web build/prerender, validation unit tests, fidelity tests, lint and local Supabase migration/15 pgTAP assertions. Browser regression jobs were still running. The share interface and latest title-normalization refinement are prepared for the next grouped commit.

Browser test fixture adjustment: the three workspace-hydration Playwright cases now set a desktop viewport explicitly before asserting the desktop sidebar. The default Playwright viewport is mobile, where that sidebar is intentionally hidden.


## Public shared-document route foundation · 2026-12-19

- Added the anonymous `/s/:token` route without introducing a router dependency.
- The page reads only through the `PublicShareRepository` interface. The runtime adapter registry is intentionally empty until a real backend is approved and configured.
- Added explicit loading, unavailable, expired, revoked and not-found states. An unconfigured adapter does not fabricate sample content or claim a link exists.
- Available snapshots render in a read-only paper layout with Copy Markdown, Download .md and Remix in MDToDocs. Remix creates a new local document and never writes to the source snapshot.
- Public rendering uses ReactMarkdown with GFM and math support. Raw HTML is not enabled.
- Added mobile/desktop browser coverage for the unconfigured route, absence of an editor and horizontal overflow.

Verification: the latest CI run had passed build, unit, fidelity, lint and Supabase migration/pgTAP stages; desktop/mobile browser regressions were still running before this route was added. New route browser coverage awaits the next CI run. No live share links can be published or read until an approved backend adapter exists. No merge or deployment.


## CI environment cleanup · 2026-12-19

The public-share route commit passed the SEO build, TypeScript build/prerender, validation unit tests, fidelity tests and lint on both Windows and Ubuntu. Browser regressions were still running at the last poll.

The Supabase database job did not reach migrations: Docker could not bind the configured Postgres host port 54322 because it was already in use. This is an environment/container cleanup collision, not a SQL or pgTAP failure. Added a best-effort `supabase stop` preflight before starting the local stack so containers left by an interrupted prior run are cleaned up. The database suite must be rerun before treating the current schema as CI-verified.

Also stabilized the share-route startup effect dependency by using a boolean route flag rather than a newly allocated RegExp match array.
