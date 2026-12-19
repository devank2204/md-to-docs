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
