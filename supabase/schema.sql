-- ============================================================
-- GAME OF LIFE - Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
create table if not exists profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique,
  full_name text,
  avatar_url text,
  goal text,
  cooldown_daily_cap integer default 15 check (cooldown_daily_cap >= 1 and cooldown_daily_cap <= 100),
  onboarding_complete boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table profiles enable row level security;
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

-- ============================================================
-- CATEGORIES
-- ============================================================
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  icon text not null default '⭐',
  color text not null default '#6366f1',
  score numeric(5,2) default 0 check (score >= 0 and score <= 100),
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table categories enable row level security;
create policy "Users can manage own categories" on categories for all using (auth.uid() = user_id);

-- ============================================================
-- SUBTOPICS
-- ============================================================
create table if not exists subtopics (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  description text,
  importance integer default 5 check (importance >= 1 and importance <= 10),
  decay_days integer default 7 check (decay_days >= 1),
  last_attended_at timestamptz,
  created_at timestamptz default now()
);

alter table subtopics enable row level security;
create policy "Users can manage own subtopics" on subtopics for all using (auth.uid() = user_id);

-- ============================================================
-- TASKS (logged activities)
-- ============================================================
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references categories(id) on delete set null,
  subtopic_id uuid references subtopics(id) on delete set null,
  title text not null,
  description text,
  duration_minutes integer check (duration_minutes > 0),
  points_earned numeric(5,2) default 0 check (points_earned >= 0),
  ai_reasoning text,
  photo_url text,
  created_at timestamptz default now()
);

alter table tasks enable row level security;
create policy "Users can manage own tasks" on tasks for all using (auth.uid() = user_id);

-- ============================================================
-- DAILY POINTS (cooldown tracking)
-- ============================================================
create table if not exists daily_points (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references categories(id) on delete cascade not null,
  date date default current_date not null,
  points_earned numeric(5,2) default 0,
  unique(user_id, category_id, date)
);

alter table daily_points enable row level security;
create policy "Users can manage own daily points" on daily_points for all using (auth.uid() = user_id);

-- ============================================================
-- CHECK-INS
-- ============================================================
create table if not exists check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  checked_in_at timestamptz default now() not null,
  checked_out_at timestamptz,
  notes text,
  duration_minutes integer generated always as (
    extract(epoch from (checked_out_at - checked_in_at)) / 60
  ) stored
);

alter table check_ins enable row level security;
create policy "Users can manage own check-ins" on check_ins for all using (auth.uid() = user_id);

-- ============================================================
-- ACHIEVEMENTS (global definitions)
-- ============================================================
create table if not exists achievements (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  icon text not null,
  rarity text default 'common' check (rarity in ('common', 'rare', 'epic', 'legendary')),
  condition_type text not null,
  condition_value numeric,
  condition_category text,
  sort_order integer default 0
);

-- Insert default achievements
insert into achievements (name, description, icon, rarity, condition_type, condition_value, sort_order) values
  ('First Step', 'Log your first task', '🌱', 'common', 'tasks_total', 1, 1),
  ('Getting Started', 'Log 10 tasks', '🚀', 'common', 'tasks_total', 10, 2),
  ('Consistent', 'Log 50 tasks', '💪', 'rare', 'tasks_total', 50, 3),
  ('Grinder', 'Log 100 tasks', '⚡', 'rare', 'tasks_total', 100, 4),
  ('Legendary', 'Log 500 tasks', '👑', 'legendary', 'tasks_total', 500, 5),
  ('Rising Star', 'Reach 25% total score', '⭐', 'common', 'total_score', 25, 6),
  ('Halfway There', 'Reach 50% total score', '🌟', 'rare', 'total_score', 50, 7),
  ('Elite', 'Reach 75% total score', '💎', 'epic', 'total_score', 75, 8),
  ('God Mode', 'Reach 90% total score', '🔥', 'legendary', 'total_score', 90, 9),
  ('Check In', 'Use check-in for the first time', '⏰', 'common', 'checkins_total', 1, 10),
  ('Professional', 'Complete 10 check-in sessions', '💼', 'rare', 'checkins_total', 10, 11),
  ('Balanced', 'Have all categories above 30%', '⚖️', 'epic', 'all_categories_above', 30, 12),
  ('Network King', 'Reach 80% in Network', '🤝', 'rare', 'category_score', 80, 13),
  ('Scholar', 'Reach 80% in Studies', '📚', 'rare', 'category_score', 80, 14),
  ('Fit King', 'Reach 80% in Physique', '💪', 'rare', 'category_score', 80, 15),
  ('Blessed', 'Reach 80% in God', '🙏', 'rare', 'category_score', 80, 16),
  ('Early Bird', 'Log a task before 7am', '🌅', 'common', 'early_task', 1, 17),
  ('Night Owl', 'Log a task after 11pm', '🌙', 'common', 'late_task', 1, 18);

-- ============================================================
-- USER ACHIEVEMENTS
-- ============================================================
create table if not exists user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  achievement_id uuid references achievements(id) on delete cascade not null,
  unlocked_at timestamptz default now(),
  unique(user_id, achievement_id)
);

alter table user_achievements enable row level security;
create policy "Users can view own achievements" on user_achievements for select using (auth.uid() = user_id);
create policy "Users can insert own achievements" on user_achievements for insert with check (auth.uid() = user_id);

-- Anyone can read achievements definitions
alter table achievements enable row level security;
create policy "Anyone can read achievements" on achievements for select using (true);

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- Update updated_at on profiles
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at before update on profiles
  for each row execute procedure update_updated_at();

create trigger categories_updated_at before update on categories
  for each row execute procedure update_updated_at();

-- ============================================================
-- VIEWS
-- ============================================================

-- Total score view (average of all category scores per user)
create or replace view user_total_score as
select
  user_id,
  round(avg(score)::numeric, 2) as total_score,
  count(*) as category_count
from categories
group by user_id;
