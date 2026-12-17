-- Recall Universal Leaderboard Schema (Supabase / PostgreSQL)
-- Run this once in your Supabase project's SQL Editor.

create table if not exists public.leaderboard_scores (
  id bigint generated always as identity primary key,
  player_name text not null check (char_length(btrim(player_name)) between 2 and 18),
  mode text not null check (mode in ('atlas', 'daily')),
  stage_id integer not null check (stage_id >= 1 and stage_id <= 100),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  date_key text null,
  flips integer not null check (flips >= 12 and flips <= 500),
  time_ms integer not null check (time_ms >= 3000 and time_ms <= 3600000),
  stars smallint not null check (stars between 1 and 3),
  created_at timestamptz not null default now()
);

-- Fast ranking indexes: fewest flips first, fastest time as tie-breaker
create index if not exists idx_leaderboard_atlas_rank
  on public.leaderboard_scores (mode, stage_id, difficulty, flips asc, time_ms asc, created_at asc);

create index if not exists idx_leaderboard_daily_rank
  on public.leaderboard_scores (mode, date_key, difficulty, flips asc, time_ms asc, created_at asc);

-- Row Level Security: anyone can read and insert valid scores; nobody can edit or delete
alter table public.leaderboard_scores enable row level security;

drop policy if exists "Public read leaderboard scores" on public.leaderboard_scores;
create policy "Public read leaderboard scores"
  on public.leaderboard_scores
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public submit leaderboard scores" on public.leaderboard_scores;
create policy "Public submit leaderboard scores"
  on public.leaderboard_scores
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(player_name)) between 2 and 18
    and flips >= 12
    and time_ms >= 3000
    and (
      (mode = 'daily' and date_key is not null and date_key ~ '^\d{4}-\d{2}-\d{2}$')
      or (mode = 'atlas' and date_key is null)
    )
  );

-- Optional quiet in-app player feedback table
create table if not exists public.player_feedback (
  id bigint generated always as identity primary key,
  player_name text null,
  rating text not null check (rating in ('love', 'good', 'improve')),
  note text null check (note is null or char_length(note) <= 500),
  stage_id integer null,
  difficulty text null,
  created_at timestamptz not null default now()
);

alter table public.player_feedback enable row level security;

drop policy if exists "Public submit player feedback" on public.player_feedback;
create policy "Public submit player feedback"
  on public.player_feedback
  for insert
  to anon, authenticated
  with check (
    rating in ('love', 'good', 'improve')
    and (note is null or char_length(note) <= 500)
  );

-- Universal Brain Games Leaderboard (Imprint, Echo, and future studio games)
create table if not exists public.brain_game_scores (
  id bigint generated always as identity primary key,
  player_name text not null check (char_length(btrim(player_name)) between 2 and 18),
  game_id text not null check (game_id in ('imprint', 'echo', 'glaze_flip', 'mosaic')),
  score integer not null check (score >= 1 and score <= 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_brain_game_rank
  on public.brain_game_scores (game_id, score desc, created_at asc);

alter table public.brain_game_scores enable row level security;

drop policy if exists "Public read brain game scores" on public.brain_game_scores;
create policy "Public read brain game scores"
  on public.brain_game_scores
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public submit brain game scores" on public.brain_game_scores;
create policy "Public submit brain game scores"
  on public.brain_game_scores
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(player_name)) between 2 and 18
    and game_id in ('imprint', 'echo', 'glaze_flip', 'mosaic')
    and score >= 1
    and score <= 500
  );
