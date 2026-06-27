-- ─────────────────────────────────────────────────────────────────────────────
-- TransferAI Supabase schema
-- Run this once in your Supabase project's SQL Editor.
-- ─────────────────────────────────────────────────────────────────────────────

-- profiles: one row per user, holds the GetStarted form payload as JSONB
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);

-- roadmaps: one row per user, holds the array of semesters
create table if not exists public.roadmaps (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  semesters   jsonb not null,
  updated_at  timestamptz not null default now()
);

-- ─── Row-level security ─────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.roadmaps enable row level security;

drop policy if exists "profiles owner read"   on public.profiles;
drop policy if exists "profiles owner write"  on public.profiles;
drop policy if exists "roadmaps owner read"   on public.roadmaps;
drop policy if exists "roadmaps owner write"  on public.roadmaps;

create policy "profiles owner read"
  on public.profiles for select
  using (auth.uid() = user_id);

create policy "profiles owner write"
  on public.profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "roadmaps owner read"
  on public.roadmaps for select
  using (auth.uid() = user_id);

create policy "roadmaps owner write"
  on public.roadmaps for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
