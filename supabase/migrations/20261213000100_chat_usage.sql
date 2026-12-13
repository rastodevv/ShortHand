-- -------- Chat messages count too: a daily cap separate from the skill quota --------
-- kind 'chat' is one chat message; outcome 'sent' is a message that got a reply.
alter table public.quota_usage drop constraint if exists quota_usage_kind_check;
alter table public.quota_usage
  add constraint quota_usage_kind_check check (kind in ('single', 'workflow', 'chat'));

alter table public.quota_usage drop constraint if exists quota_usage_outcome_check;
alter table public.quota_usage
  add constraint quota_usage_outcome_check check (outcome in ('delivered', 'blocked', 'sent'));
