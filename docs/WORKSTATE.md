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


