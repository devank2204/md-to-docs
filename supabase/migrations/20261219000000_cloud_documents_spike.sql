-- Local Supabase spike only. No production project or credentials are required.
-- All mutations go through SECURITY DEFINER RPCs, with owner identity from auth.uid().

create table public.account_quotas (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  used_bytes bigint not null default 0 check (used_bytes >= 0),
  quota_bytes bigint not null default 10485760 check (quota_bytes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Document' check (char_length(title) between 1 and 200),
  markdown text not null default '',
  content_bytes bigint not null default 0 check (content_bytes between 0 and 1048576),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index documents_owner_updated_idx on public.documents(owner_id, updated_at desc);

alter table public.account_quotas enable row level security;
alter table public.account_quotas force row level security;
alter table public.documents enable row level security;
alter table public.documents force row level security;

create policy "Owners can read their quota" on public.account_quotas
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owners can read their documents" on public.documents
  for select to authenticated using ((select auth.uid()) = owner_id);

revoke all on public.account_quotas from anon, authenticated;
grant select on public.account_quotas to authenticated;
revoke all on public.documents from anon, authenticated;
grant select on public.documents to authenticated;

create or replace function public.create_account_quota()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.account_quotas(owner_id) values (new.id)
  on conflict (owner_id) do nothing;
  return new;
end;
$$;
revoke all on function public.create_account_quota() from public, anon, authenticated;
create trigger on_auth_user_created_quota after insert on auth.users
  for each row execute function public.create_account_quota();
insert into public.account_quotas(owner_id)
select id from auth.users on conflict (owner_id) do nothing;

create or replace function public.adjust_account_usage()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.account_quotas set used_bytes = used_bytes + new.content_bytes, updated_at = clock_timestamp()
      where owner_id = new.owner_id;
    return new;
  elsif tg_op = 'UPDATE' then
    update public.account_quotas set used_bytes = used_bytes - old.content_bytes + new.content_bytes, updated_at = clock_timestamp()
      where owner_id = new.owner_id;
    return new;
  else
    update public.account_quotas set used_bytes = used_bytes - old.content_bytes, updated_at = now()
      where owner_id = old.owner_id;
    return old;
  end if;
end;
$$;
revoke all on function public.adjust_account_usage() from public, anon, authenticated;
create trigger documents_adjust_usage after insert or update of content_bytes or delete on public.documents
  for each row execute function public.adjust_account_usage();

create or replace function public.save_document(
  p_document_id uuid, p_title text, p_markdown text, p_expected_updated_at timestamptz default null
)
returns table(document_id uuid, revision_updated_at timestamptz, bytes_used bigint, bytes_quota bigint)
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_bytes bigint;
  v_quota public.account_quotas%rowtype;
  v_document public.documents%rowtype;
begin
  if v_owner is null then raise exception using errcode = '42501', message = 'authentication_required'; end if;
  if p_markdown is null or p_title is null or char_length(p_title) not between 1 and 200 then
    raise exception using errcode = '22023', message = 'invalid_document';
  end if;
  v_bytes := octet_length(convert_to(p_markdown, 'UTF8'));
  if v_bytes > 1048576 then raise exception using errcode = '22001', message = 'document_too_large'; end if;

  select * into v_quota from public.account_quotas where owner_id = v_owner for update;
  if not found then raise exception using errcode = 'P0002', message = 'account_quota_missing'; end if;

  if p_document_id is null then
    if v_quota.used_bytes + v_bytes > v_quota.quota_bytes then
      raise exception using errcode = 'P0001', message = 'account_quota_exceeded';
    end if;
    insert into public.documents(owner_id, title, markdown, content_bytes)
      values (v_owner, p_title, p_markdown, v_bytes) returning * into v_document;
  else
    select * into v_document from public.documents where id = p_document_id and owner_id = v_owner for update;
    if not found then raise exception using errcode = 'P0002', message = 'document_not_found'; end if;
    if p_expected_updated_at is null or v_document.updated_at <> p_expected_updated_at then
      raise exception using errcode = '40001', message = 'document_conflict';
    end if;
    if v_quota.used_bytes - v_document.content_bytes + v_bytes > v_quota.quota_bytes then
      raise exception using errcode = 'P0001', message = 'account_quota_exceeded';
    end if;
    update public.documents set title = p_title, markdown = p_markdown, content_bytes = v_bytes, updated_at = clock_timestamp()
      where id = p_document_id returning * into v_document;
  end if;

  select q.used_bytes, q.quota_bytes into bytes_used, bytes_quota
    from public.account_quotas q where q.owner_id = v_owner;
  document_id := v_document.id;
  revision_updated_at := v_document.updated_at;
  return next;
end;
$$;

create or replace function public.delete_document(p_document_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_deleted integer;
begin
  if v_owner is null then raise exception using errcode = '42501', message = 'authentication_required'; end if;
  perform 1 from public.account_quotas where owner_id = v_owner for update;
  if not found then raise exception using errcode = 'P0002', message = 'account_quota_missing'; end if;
  delete from public.documents where id = p_document_id and owner_id = v_owner;
  get diagnostics v_deleted = row_count;
  return v_deleted = 1;
end;
$$;

revoke all on function public.save_document(uuid, text, text, timestamptz) from public, anon;
revoke all on function public.delete_document(uuid) from public, anon;
grant execute on function public.save_document(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.delete_document(uuid) to authenticated;
