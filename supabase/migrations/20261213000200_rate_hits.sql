-- -------- Per-IP rate limits, shared by every server instance --------
-- On Vercel each function instance has its own memory, so counts kept there let people get
-- round the limits by landing on different instances. The hits are kept here instead.
-- A key is "<window>:<ip>"; rows are deleted once they are older than the longest window (1 h).
create table if not exists public.rate_hits (
  key text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_key_at on public.rate_hits (key, at);
alter table public.rate_hits enable row level security; -- no policies: only the server reaches it

-- Record a hit for p_key. Returns 0 when it is allowed, else the seconds until the oldest
-- hit in the window expires (the hit is then not recorded).
create or replace function public.rate_hit(p_key text, p_limit int, p_window int)
returns double precision
language plpgsql
set search_path = ''
as $$
declare
  since timestamptz := now() - make_interval(secs => p_window);
  n int;
  oldest timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext(p_key)); -- one instance counts a key at a time
  delete from public.rate_hits where key = p_key and at <= since;
  select count(*), min(at) into n, oldest from public.rate_hits where key = p_key;
  if n >= p_limit then
    return extract(epoch from oldest + make_interval(secs => p_window) - now());
  end if;
  insert into public.rate_hits (key) values (p_key);
  if random() < 0.01 then -- now and then, drop the hits of addresses that never came back
    delete from public.rate_hits where at < now() - interval '1 hour';
  end if;
  return 0;
end;
$$;

revoke all on function public.rate_hit(text, int, int) from public, anon, authenticated;
