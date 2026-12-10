-- -------- Row-level security (PLAN.md Phase 4) --------
-- Users read only their own rows; admins read everything; writes only through the server.
-- The server uses the service role, which bypasses RLS. Tables with no policy are server-only.

-- -------- is_admin(): checked without RLS, so policies on profiles don't loop --------
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- -------- Turn RLS on everywhere; signed-out visitors (anon) get no table access at all --------
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.generations enable row level security;
alter table public.quota_usage enable row level security;
alter table public.flagged_requests enable row level security;
alter table public.knowledge_chunks enable row level security;

revoke all on public.profiles, public.jobs, public.generations, public.quota_usage,
  public.flagged_requests, public.knowledge_chunks from anon;

-- Signed-in users may only read (and only what the policies below allow).
revoke insert, update, delete, truncate on public.profiles, public.jobs, public.generations,
  public.quota_usage, public.flagged_requests, public.knowledge_chunks from authenticated;

-- -------- Read policies --------
create policy "own profile, or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "own jobs, or admin" on public.jobs
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "own generations, or admin" on public.generations
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "admins only" on public.flagged_requests
  for select to authenticated
  using ((select public.is_admin()));

-- quota_usage and knowledge_chunks: no policy, so server only.
