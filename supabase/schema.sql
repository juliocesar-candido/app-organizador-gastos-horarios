-- Rode este arquivo inteiro no Supabase: SQL Editor > New query > Run

-- Hábitos que se repetem todo dia (ex.: "Estudar inglês 15min")
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  time text,                 -- "HH:MM" ou null
  timer_minutes int,         -- se preenchido, só conclui rodando o temporizador
  start_date date not null default current_date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Tarefas/metas de um dia (avulsas ou geradas por um hábito)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id uuid references public.habits(id) on delete cascade,
  title text not null,
  date date not null,
  time text,
  timer_minutes int,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  unique (habit_id, date)
);

create index if not exists tasks_user_date_idx on public.tasks (user_id, date);

-- Segurança: cada usuário só enxerga e altera os próprios dados
alter table public.habits enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "habits_own" on public.habits;
create policy "habits_own" on public.habits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tasks_own" on public.tasks;
create policy "tasks_own" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
