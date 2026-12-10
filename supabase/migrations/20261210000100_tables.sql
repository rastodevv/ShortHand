-- -------- Shorthand tables (PLAN.md Phase 4) --------
-- All writes go through the server (service role). Who can read what is in the RLS migration.

create extension if not exists vector with schema extensions;

-- -------- profiles: one row per user, created automatically at sign-up --------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -------- jobs: one generation job; TTL, priority and resume (SPEC.md, Operations) --------
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('single', 'workflow')),
  status text not null default 'pending'
    check (status in ('pending', 'running', 'succeeded', 'failed', 'blocked', 'expired')),
  step text not null default 'safety',
  priority integer not null default 0,
  attempts integer not null default 0 check (attempts >= 0),
  request text not null check (length(request) <= 200000),
  plan jsonb,
  expires_at timestamptz not null default now() + interval '15 minutes',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The resume queue reads unfinished jobs by priority, skipping expired ones.
create index jobs_queue_idx on public.jobs (status, priority desc, expires_at);
create index jobs_user_idx on public.jobs (user_id, created_at desc);

-- -------- generations: every delivered skill or workflow (file lives in Storage) --------
create table public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete set null,
  kind text not null check (kind in ('single', 'workflow')),
  name text not null check (name ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(name) <= 64),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create index generations_user_idx on public.generations (user_id, created_at desc);

-- -------- quota_usage: counted requests (failed ones are never stored, so never count) --------
create table public.quota_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('single', 'workflow')),
  outcome text not null check (outcome in ('delivered', 'blocked')),
  created_at timestamptz not null default now()
);

create index quota_usage_user_idx on public.quota_usage (user_id, kind, created_at desc);

-- -------- flagged_requests: what the safety check blocked, for admin review --------
create table public.flagged_requests (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  layer text not null check (layer in ('precheck', 'moderation', 'guard')),
  reasons text[] not null,
  hints text[] not null default '{}',
  request_start text not null check (length(request_start) <= 300),
  documents text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index flagged_requests_time_idx on public.flagged_requests (created_at desc);

-- -------- knowledge_chunks: RAG text and embeddings (Phase 5) --------
-- 1536 dimensions = OpenAI text-embedding-3-small; change in a new migration if Phase 5 picks another.
create table public.knowledge_chunks (
  id bigint generated always as identity primary key,
  source text not null,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  embedding extensions.vector(1536),
  created_at timestamptz not null default now(),
  unique (source, chunk_index)
);

create index knowledge_chunks_embedding_idx
  on public.knowledge_chunks using hnsw (embedding extensions.vector_cosine_ops);
