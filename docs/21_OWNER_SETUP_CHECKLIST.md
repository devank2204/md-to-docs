# Owner setup checklist: cloud storage spike

This checklist contains the few steps that require the repository owner's machine, credentials or product decisions. Everything else in the current batch is prepared in code/docs.

## A. Run the local database proof

**Requires:** Docker Desktop running and Supabase CLI installed. No Google credentials or hosted Supabase project are needed for this part.

From the repository root:

```bash
pnpm install
pnpm db:start
pnpm db:reset
pnpm db:test
```

Expected:
- Supabase local services start successfully.
- The migration applies without SQL errors.
- pgTAP reports all 15 assertions passing.

If a command fails, save the complete terminal output. Do not continue to OAuth or frontend integration until migration and database tests pass.

When finished with local services:

```bash
pnpm db:stop
```

## B. Decisions to make only after the database proof

1. **Provider:** Supabase remains a proof-of-concept candidate, not a production commitment. Decide only after reviewing test results, operational limits and current pricing.
2. **Version history:** Choose when a version is created, how many are retained, whether versions count toward quota, and what restore means. Cloud saves should not ship until this is defined.
3. **Pilot quota:** Current 1 MiB/document and 10 MiB/account values are provisional engineering defaults, not public plan promises.

No comments, collaboration, public share-link schema or frontend sync should be added as a shortcut around these gates.

## C. Optional Google OAuth proof

Only do this after the local database tests pass.

1. Create a Google OAuth client for local development.
2. Use the exact callback URL printed by local Supabase Auth. The default local callback is `http://localhost:54321/auth/v1/callback`.
3. Supply the client ID and secret only through local environment configuration. Never commit them and never put the secret in a `VITE_*` variable.
4. Enable the Google provider in local Supabase configuration for the test session, then verify sign-in, callback, refresh and sign-out.
5. Keep production OAuth and production public sign-up disabled until a separate deployment review.

OAuth credentials are not needed for A or for pgTAP.

## D. Frontend integration gate

Not yet authorized by this spike. Before implementation:
- approve the provider;
- settle the version policy;
- agree on explicit Save to cloud UX and failure/conflict recovery;
- verify anonymous local editing remains unchanged.

The future app client must preserve local drafts on every auth/network/quota/conflict failure. Do not add a Supabase browser client or cloud sync until these gates are closed.
