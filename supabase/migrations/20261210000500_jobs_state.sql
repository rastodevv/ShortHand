-- -------- Jobs for the streaming API (PLAN.md Phase 6) --------
-- state: what's needed to run or resume a job (plan, pasted skills, choice, result).
-- 'planned': safety and plan done, waiting for the user's Single/Workflow choice.

alter table public.jobs add column state jsonb not null default '{}'::jsonb;

alter table public.jobs drop constraint jobs_status_check;
alter table public.jobs add constraint jobs_status_check
  check (status in ('planned', 'running', 'succeeded', 'failed', 'blocked', 'expired'));
alter table public.jobs alter column status set default 'planned';
