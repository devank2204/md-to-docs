# Supabase local spike

**Status:** Local schema/RLS scaffold only. Not a provider approval and not production-ready.

This spike is isolated from the existing app. It creates no frontend auth UI, does not alter anonymous local editing, and does not connect to production data.

## What this scaffold tests

- Authenticated users can read only their own documents and quota row.
- Direct client writes are denied. Mutations use narrowly scoped RPCs.
- Ownership is derived from auth.uid(), never a browser-supplied owner ID.
- A per-account row lock serializes saves before quota checks.
- UTF-8 byte counts are computed in Postgres.
- Document writes and quota accounting run in one transaction.
- Updates require the last updated_at value and reject stale writes.
- Account deletion cascades through quota and document rows.

The initial limits mirror the provisional contract: 1 MiB per document and 10 MiB per account. These are not user-facing promises.

## Local setup

Requirements: Docker and Supabase CLI.

1. Run `pnpm db:start` (or `supabase start`).
2. Apply migrations with `pnpm db:reset` (or `supabase db reset`).
3. Run the automated database suite with `pnpm db:test` (or `supabase test db`).
4. Open local Studio at http://127.0.0.1:54323 if manual inspection is needed.
5. Use only the local project URL and local anon key printed by `supabase start`.
6. For future Vite client work, copy `apps/web/.env.example` to `apps/web/.env.local` and fill the local URL and anon key. Do not add a service-role key to Vite variables.
7. Google OAuth is deliberately disabled by default. Configure local Google client ID/secret environment variables only when ready to test the callback. The standard local callback is http://localhost:54321/auth/v1/callback. Register the exact callback URL shown by local Supabase Auth.

No secrets belong in this repository. Do not commit .env files, access tokens, service-role keys or OAuth client secrets.

## Automated database regression suite

The pgTAP suite lives at `supabase/tests/cloud_documents.test.sql`. It covers owner isolation, owner-only updates/deletes, stale revision rejection, quota accounting/enforcement, direct-write denial and account deletion cascades. Run it with `pnpm db:test` after `pnpm db:start` and `pnpm db:reset`. The suite does not replace the manual concurrent-write test.

## Database acceptance checks

1. Sign in as User A. Call save_document(null, 'A private doc', '# Private A', null). Confirm one document and matching quota usage.
2. Sign in as User B. Query public.documents and public.account_quotas. User A's rows must be invisible.
3. As User B, call delete_document with User A's document UUID. It must return false and leave the document intact.
4. As User B, call save_document with User A's UUID. It must fail as document_not_found.
5. As User A, update with the exact returned revision_updated_at. Repeat with the old timestamp. The second update must fail with document_conflict.
6. Lower a test account quota below the next write size using local SQL. An over-quota write must fail and leave document and usage unchanged.
7. Attempt concurrent writes whose combined size exceeds quota. Only writes fitting within quota may commit.
8. Attempt direct REST insert/update/delete against public.documents as an authenticated user. All must be denied.
9. Delete User A from local Auth. Its quota and documents must cascade away.
10. Simulate a failed RPC request. The client must not display a successful save.

## Manual concurrent quota test

The pgTAP suite verifies normal quota enforcement. This separate two-session test verifies the account-row lock under real concurrent transactions.

Use a fresh local test user. Replace the UUID below with that user's auth UUID. Connect two `psql` sessions to the local Supabase Postgres instance (connection details are printed by `supabase status`). First, in an admin SQL session, set a deliberately small quota:

```sql
update public.account_quotas
set used_bytes = 0, quota_bytes = 100
where owner_id = 'REPLACE-WITH-TEST-USER-UUID';
```

In Session A, begin a transaction and leave it open after the save:

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'REPLACE-WITH-TEST-USER-UUID', true);
select * from public.save_document(null, 'Concurrent A', repeat('a', 70), null);
-- Do not commit yet.
```

In Session B, run:

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'REPLACE-WITH-TEST-USER-UUID', true);
select * from public.save_document(null, 'Concurrent B', repeat('b', 70), null);
```

Session B should wait on the account quota row. Now commit Session A:

```sql
commit;
```

Expected result: Session B resumes and fails with `account_quota_exceeded`. Roll back Session B's aborted transaction:

```sql
rollback;
```

Finally, from an admin session, verify exactly one of the two documents exists and `used_bytes` is 70. If both saves commit or the usage differs, do not proceed to frontend integration.

## OAuth and deployment gate

The database migration alone does not prove Google OAuth or production callback configuration. The full spike remains blocked until a Supabase project and Google OAuth client are configured.

Do not add auth UI or cloud sync, enable production public sign-up, put a service-role key in Vite variables, or treat Supabase as selected until cross-user isolation, quota concurrency, callback and failure tests pass.

## Known gaps

- Version rows and retained-version quota accounting are not implemented. The product contract requires a version policy before cloud saves ship.
- No production API/server adapter exists. These RPCs are a local database spike, not an approved app integration.
- Google OAuth remains disabled until credentials and redirect URLs are configured.
- Backup retention, deletion retention and operational recovery still require provider-level validation.
