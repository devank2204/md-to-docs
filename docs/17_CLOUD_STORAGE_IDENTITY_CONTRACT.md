# Cloud Storage and Google Identity Contract

**Status:** Architecture contract drafted; provider decision pending a small technical spike  
**Date:** 18 December 2026  
**Scope:** Level 1 private cloud documents and the identity boundary required before implementation.

This document defines the product and security contract. It does not claim that authentication, cloud storage, API routes or database migrations exist.

## 1. Product invariants

1. Local editing, conversion, import and export work without an account.
2. Reading a public share link will work without an account.
3. Google sign-in appears only after the user chooses **Save to cloud** or **Share**.
4. A local draft remains intact if sign-in, network, quota or cloud persistence fails.
5. A cloud save is successful only after the durable database write is confirmed.
6. A cloud document is private to its owner until the owner explicitly publishes a share snapshot.
7. The browser never receives a database service-role secret or other privileged server credential.
8. Document content is excluded from analytics, logs and error telemetry.

## 2. Identity contract

- Google is the only sign-in provider in Level 1.
- The application identifies an owner by the provider's stable subject/user ID, not by email address.
- Email and display name are profile attributes, not authorization keys. Email can change.
- A verified identity maps to one stable internal owner ID. Provider account linking and duplicate-account recovery must be defined before enabling multiple providers.
- Session credentials must be short-lived or refreshable, stored using the selected provider's recommended secure flow, and never written into document content or URLs.
- Sign-out removes the active cloud session but does not delete cloud data.
- Account deletion must revoke sessions and remove owned documents, versions and share records according to the published deletion/retention policy.

**Trigger:** No login prompt on initial load, first paste, local save or public read. Prompt only when the user explicitly chooses a cloud action.

## 3. Provider evaluation

### Candidate A: Supabase

Advantages:
- One managed Postgres database, Google OAuth authentication, and object storage if binary assets are added later.
- Row Level Security can enforce owner isolation at the database boundary.
- A single platform reduces the amount of authentication and storage plumbing to maintain.

Current published Free plan facts checked 18 December 2026:
- $0/month, 50,000 monthly active users, 500 MB database, 1 GB file storage, 5 GB egress.
- Free projects pause after one week of inactivity.
- Pro starts at $25/month, includes 8 GB database, 100 GB file storage, 250 GB egress and daily backups retained for seven days.

The inactivity pause makes Free suitable for a prototype or active pilot, not a production availability promise. A continuously used production service should budget for the paid tier.

### Candidate B: Cloudflare Workers + D1 + R2

Advantages:
- Workers provide the API boundary; D1 stores relational metadata/content; R2 is suitable for larger binary objects.
- Current Free limits include 100,000 Worker requests/day, D1 5 GB total account storage, 5 million rows read/day and 100,000 rows written/day.
- R2 Standard includes 10 GB-month storage, 1 million Class A requests and 10 million Class B requests per month, with no egress charge.

Trade-offs:
- Google OAuth, session lifecycle, account linking, authorization and secure cookie handling would need more application-level implementation or a separate identity provider.
- D1 has a 500 MB maximum size per database on Free, 2 MB maximum row/string/blob size and single-threaded query execution per database.
- This is a good cost-control and edge deployment option, but it is not automatically simpler or safer for this first identity feature.

### Provisional recommendation

Run a Supabase proof of concept first. It is the lower-risk path for a solo implementation because Google OAuth, Postgres and RLS are integrated. Do not treat the Free tier as the production hosting plan because of the inactivity pause. If the pilot validates demand, decide whether the $25/month Pro baseline is justified.

Do not add R2 for Markdown-only content. The existing product input ceiling is 1 MB and the proposed cloud account quota is 10 MiB. Store Markdown text in Postgres initially. Revisit object storage only if binary document assets become a real requirement.

The provider decision is **not final** until the spike verifies Google OAuth on the production domain, server-side ownership enforcement, atomic quota enforcement, and failure behavior. No account or data migration should be necessary to switch before launch.

## 4. Initial data model

Use provider UUIDs for internal IDs where practical. Store timestamps in UTC. Use database constraints for ownership and uniqueness.

### users / profiles

Prefer the provider's auth user table as the identity source. Add an application profile table only when product-owned fields are needed.

- `id`: stable auth user UUID, primary key / foreign key to auth identity.
- `display_name`: optional, user-editable.
- `created_at`, `updated_at`.

Do not copy provider access tokens, refresh tokens or secrets into this table.

### documents

- `id`: UUID primary key.
- `owner_id`: required auth user UUID.
- `title`: bounded plain text.
- `markdown`: current Markdown source, treated as untrusted text.
- `content_bytes`: server-computed UTF-8 byte length.
- `created_at`, `updated_at`.

Indexes: `(owner_id, updated_at DESC)`. Every read/update/delete is scoped to the authenticated owner.

### document_versions

- `id`: UUID primary key.
- `document_id`: required document UUID.
- `owner_id`: required auth user UUID, constrained to match the parent document.
- `revision`: monotonically increasing per document.
- `markdown`: immutable Markdown snapshot.
- `content_bytes`: server-computed UTF-8 byte length.
- `created_at`, optional bounded `label`.

Unique constraint: `(document_id, revision)`. Versions count towards the account byte quota. Do not create a version for every keystroke. Version creation policy is a separate small design decision before Task 06.

### share_links (later task, contract only)

- `id`: UUID primary key.
- `document_id`, `owner_id`: owner-scoped foreign keys.
- `published_version_id`: required immutable version reference.
- `token_hash`: unique hash of a high-entropy random token. Never store the raw token.
- `created_at`, `expires_at`, `revoked_at`.

A public read checks token hash, revocation and expiry on every request. Expiring a link does not delete the private document or its versions. Public links are read-only and unlisted.

## 5. Quota contract

Provisional pilot limits from the product scope:
- 10 MiB total per account, including current documents and retained versions.
- 1 MiB maximum per document/version.
- No fixed document-count limit presented to users.

Enforcement requirements:
- Compute UTF-8 byte length on the trusted server. Never trust a client-supplied byte count.
- Reserve/check quota and write content atomically. Concurrent saves must not exceed quota.
- A rejected save returns a typed quota error and leaves the browser's local draft unchanged.
- Display usage and explain that versions count before the user reaches the limit.
- Keep a separate internal abuse guard for pathological metadata/version counts. It must not masquerade as a normal plan limit.
- Recalculate the 10 MiB pilot quota after measuring real document sizes and provider usage.

## 6. API behavior contract

Exact routes are intentionally deferred until the provider spike.

Required operations:
- Get current authenticated identity.
- List the owner's documents with title and timestamps, without returning all Markdown bodies.
- Create a cloud document.
- Update a cloud document with an explicit revision/updated-at conflict check.
- Load one owner document.
- Delete one owner document and its versions.
- Read account quota usage.
- Later: publish a specific immutable version, read a public share, extend expiry, revoke a link.

Every owner operation verifies identity and ownership server-side. Never accept `owner_id` from the browser as authority. Never expose private document listing or search publicly.

## 7. Failure semantics

- OAuth cancelled/failed: return to the unchanged local draft.
- Network unavailable: keep editing locally; show that cloud save did not complete.
- Quota exceeded: preserve local draft and show used/available bytes with a next action.
- Database/object write failed: do not show Saved; retain local copy and offer retry.
- Concurrent update: do not silently overwrite; return conflict and preserve both the local draft and latest cloud revision.
- Sign-out: keep local documents untouched.
- Account deletion: require explicit confirmation and clearly state the scope of permanent deletion and any backup-retention delay.

## 8. Privacy and security requirements

- Enforce owner access in database policies (RLS where supported) and in any server API.
- Never expose service-role/admin credentials to the browser.
- Validate request size and document size before parsing or writing.
- Parameterize database queries.
- Treat Markdown, titles and imported content as untrusted input.
- Do not server-fetch URLs embedded in Markdown.
- Do not log Markdown, share tokens, OAuth tokens or full request bodies.
- Rate-limit sign-in callbacks, saves, version creation and public reads.
- Configure production and local OAuth redirect URLs explicitly.
- Define backup retention, account deletion and operational recovery before launch.
- Public share content must be a published immutable version, not the live private document.

## 9. Technical spike and decision gate

Build a throwaway spike, not product UI. It must prove:

1. Google sign-in and sign-out work on localhost and the intended production callback domain.
2. The browser receives a user session but never a service-role key.
3. A user can create/read/update their own test row.
4. A second user cannot read or mutate the first user's row, including direct API calls.
5. A server-side atomic quota check rejects an over-limit write.
6. An interrupted/failed write is not reported as saved.
7. Account deletion can cascade through profile-owned test data.

Record exact setup steps, environment variables (names only), observed failures, and a cost/limit snapshot. Do not commit secrets. Do not connect production data or enable public sign-up until the spike passes.

## 10. Explicitly deferred

- Cloud document UI and synchronization.
- Public share-link implementation.
- R2 or other object storage for Markdown.
- Comments, suggestions, collaboration and notifications.
- Billing, paid plans and user-facing upgrade flows.
- Custom usernames/vanity URLs.
- A general-purpose backend framework or premature abstraction layer.

## Sources checked 18 December 2026

- Supabase pricing: https://supabase.com/pricing
- Supabase Auth documentation: https://supabase.com/docs/guides/auth
- Cloudflare Workers pricing and limits: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/

