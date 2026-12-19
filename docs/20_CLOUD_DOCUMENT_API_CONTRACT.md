# Cloud document API contract

**Status:** Provider-neutral contract draft. No application client or auth UI is connected.

The app remains fully usable without an account. Cloud operations begin only after an explicit user action.

## Identity boundary

- The browser obtains a Supabase user session through the approved OAuth flow.
- The browser may use the project URL and publishable/anon key. These are public identifiers, not secrets.
- Never ship the service-role key, database password, OAuth client secret or signing secret to the browser.
- Every mutation derives owner identity from the verified session/database, never a browser-supplied owner ID.
- Email is profile metadata, not the stable owner key. Use the Supabase user UUID.

## Application operations

| Operation | Auth | Contract |
|---|---|---|
| Get identity | Required | Return stable user ID and minimal profile fields |
| List documents | Required | Metadata only, sorted by updated time; do not return every Markdown body |
| Load document | Required | Return title, Markdown, byte count, updated timestamp |
| Create document | Required | Atomic quota check and save |
| Update document | Required | Require last revision timestamp; return conflict if stale |
| Delete document | Required | Delete only the owner's document |
| Read quota | Required | Return used bytes and quota bytes |

Initial spike mapping:
- Read/list: owner-filtered Postgres queries protected by RLS.
- Create/update: save_document RPC.
- Delete: delete_document RPC.
- Quota: owner-filtered account_quotas read.

## Save semantics

- Local editor state is the source of truth until the server confirms a save.
- Never display "Saved to cloud" before the RPC succeeds.
- On network/auth/quota/conflict failure, preserve the local draft and show a specific recoverable state.
- A conflict must not silently overwrite either version. Offer reload/compare or save as a copy only after the product flow is designed.
- Do not call save on every keystroke. Debounce and save on meaningful pause/explicit action; exact cadence requires measurement.
- Do not create history versions for every autosave. Version creation policy is a separate decision gate.

## List and payload behavior

- List requests return document metadata only.
- Load a document body only after opening it.
- Bound list page size and response size.
- Do not include Markdown bodies in analytics, logs, error reports or feedback.
- Do not fetch arbitrary external URLs embedded in Markdown on the server.

## Version history decision gate

Before enabling cloud saves, decide:
1. Whether a version is created on explicit save, manual checkpoint, or a time/meaningful-change threshold.
2. Whether the current body counts toward quota once or alongside retained versions.
3. Retention cap and pruning behavior.
4. Whether restoring a version creates a new head revision (recommended) rather than mutating old history.

Until decided, cloud save may store only the current body and revision timestamp. Do not claim cloud version history is available.

## Public sharing boundary

Public share links are not part of this API yet. When added:
- Publish an immutable snapshot with a random high-entropy token.
- Store a token hash, not the raw token.
- Public reads expose only explicitly published snapshots.
- Expiry and revocation must be checked on every read; caches must not outlive link validity.
- A public share token must never mutate the private source document.

## Local persistence boundary

The browser's Zustand persistence layer remains the local source of truth. Its storage adapter is intentionally synchronous and reports read/write/remove failures to the UI without interrupting editing. It is not a cloud adapter and must not be replaced with a network-backed storage implementation.

Future cloud sync should be an explicit document-repository operation layered beside local persistence:
- local edits remain available immediately and survive cloud outages;
- remote save success is tracked separately from local save success;
- cloud conflicts never overwrite the local draft silently;
- authentication and remote quota failures do not disable local editing.

The browser-storage adapter is now extracted and covered by unit tests. The next step is to stabilize and test the local document hydration/migration boundary before designing a repository API that can be integrated without duplicating document state.

## TypeScript adapter contract

The provider-neutral interface lives in `apps/web/src/cloud/documentRepository.ts`. It defines:
- current identity;
- paginated document metadata listing;
- one-document loading;
- create/update with an expected revision on updates;
- owner-scoped deletion;
- quota usage;
- typed authentication, not-found, conflict, quota, size, validation and network errors.

The interface is not wired into the UI and performs no network requests. The current Zustand store remains the only local document state source. A separate local repository would duplicate state and create a second persistence path; the remote adapter should be layered beside local-first editing only when the provider gate is approved.

## Public share adapter contract

The read-only sharing boundary is defined separately in `apps/web/src/cloud/shareRepository.ts`:
- publish an immutable snapshot with a 7, 30 or 90 day expiry (30 days by default);
- list owner-managed link metadata;
- extend expiry without changing the share ID/URL;
- revoke a link;
- anonymously read a snapshot with explicit `available`, `expired`, `revoked` or `not_found` status.

The public read returns only the published snapshot, not the live private document or owner identity. Expiry and revocation must be checked on every read. The interface performs no network requests and does not create a database schema; the provider and token-generation implementation remain gated on the local proof and owner approval.
