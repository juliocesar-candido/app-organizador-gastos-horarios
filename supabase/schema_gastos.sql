-- Etapa 2 (gastos). Rode no Supabase: SQL Editor > New query > Run
-- Pode rodar sem medo: o que já existe das tarefas não é alterado.

-- Cartões de crédito
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  closing_day int not null check (closing_day between 1 and 31),
  due_day int not null check (due_day between 1 and 31),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Gastos (valor em centavos para não ter erro de arredondamento)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  amount_cents int not null check (amount_cents > 0),
  category text not null,
  description text,
  method text not null check (method in ('pix_debito', 'credito')),
  card_id uuid references public.cards(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((method = 'credito' and card_id is not null) or method = 'pix_debito')
);

create index if not exists expenses_user_date_idx on public.expenses (user_id, date);

-- Faturas que você já marcou como pagas
create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  closing_date date not null,
  paid_at timestamptz not null default now(),
  unique (card_id, closing_date)
);

-- Segurança: cada usuário só enxerga e altera os próprios dados
alter table public.cards enable row level security;
alter table public.expenses enable row level security;
alter table public.invoice_payments enable row level security;

drop policy if exists "cards_own" on public.cards;
create policy "cards_own" on public.cards
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "expenses_own" on public.expenses;
create policy "expenses_own" on public.expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "invoice_payments_own" on public.invoice_payments;
create policy "invoice_payments_own" on public.invoice_payments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
