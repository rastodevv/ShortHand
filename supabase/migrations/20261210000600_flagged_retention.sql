-- -------- Privacy: blocked requests aren't kept forever (review I2, 2026-12-10) --------
-- flagged_requests stores up to 300 characters of the user's text. This deletes rows older
-- than the given number of days. Server only; Phase 10 runs it on a schedule.

create function public.delete_old_flagged_requests(keep_days integer default 90)
returns integer
language sql
set search_path = ''
as $$
  with gone as (
    delete from public.flagged_requests
    where created_at < now() - make_interval(days => keep_days)
    returning 1
  )
  select count(*)::integer from gone;
$$;

revoke execute on function public.delete_old_flagged_requests(integer)
  from public, anon, authenticated;
