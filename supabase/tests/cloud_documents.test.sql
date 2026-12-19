begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'owner-a@mdtodocs.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'owner-b@mdtodocs.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now())
on conflict (id) do nothing;

create temporary table spike_document (id uuid not null, revision timestamptz not null);
grant select, insert on spike_document to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
insert into spike_document
select document_id, revision_updated_at
from public.save_document(null, 'Private A', '# Owner A private document', null);

select is((select count(*)::integer from public.documents), 1, 'owner A can read own document');
select is((select count(*)::integer from public.account_quotas), 1, 'owner A can read own quota');
select ok((select used_bytes > 0 from public.account_quotas), 'saving a document increments quota usage');
select is(
  (select count(*)::integer from public.save_document(
    (select id from spike_document), 'Updated by A', '## Updated', (select revision from spike_document)
  )),
  1,
  'owner A can update with the latest revision timestamp'
);
select throws_ok(
  format('select * from public.save_document(%L, %L, %L, %L)',
    (select id from spike_document), 'Stale update', 'stale content', (select revision from spike_document)),
  '40001', 'document_conflict', 'owner A cannot overwrite a newer revision with a stale timestamp'
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.documents), 0, 'owner B cannot read owner A document');
select is((select count(*)::integer from public.account_quotas), 1, 'owner B sees only own quota');
select is(public.delete_document((select id from spike_document)), false, 'owner B cannot delete owner A document');
select throws_ok(
  format('select * from public.save_document(%L, %L, %L, null)',
    (select id from spike_document), 'Hijack', 'attempt'),
  'P0002', 'document_not_found', 'owner B cannot update owner A document'
);

reset role;
update public.account_quotas set quota_bytes = used_bytes + 1
where owner_id = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select throws_ok(
  $$select * from public.save_document(null, 'Too large for account', 'more than one byte over quota', null)$$,
  'P0001', 'account_quota_exceeded', 'account quota rejects a write over remaining bytes'
);
select throws_ok(
  $$insert into public.documents(owner_id, title, markdown, content_bytes)
    values (auth.uid(), 'Direct write', 'bypass', 6)$$,
  '42501', null, 'authenticated clients cannot bypass the save RPC'
);

reset role;
delete from auth.users where id = '10000000-0000-4000-8000-000000000001';
select is(
  (select count(*)::integer from public.documents where owner_id = '10000000-0000-4000-8000-000000000001'),
  0,
  'deleting an account cascades its documents'
);
select is(
  (select count(*)::integer from public.account_quotas where owner_id = '10000000-0000-4000-8000-000000000001'),
  0,
  'deleting an account cascades its quota row'
);
select ok(
  not has_table_privilege('authenticated', 'public.documents', 'UPDATE'),
  'authenticated clients cannot update documents directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.documents', 'DELETE'),
  'authenticated clients cannot delete documents directly'
);
select * from finish();
rollback;
