-- ---------------------------------------------------------------------------
-- expenses: gastos variáveis.
-- ---------------------------------------------------------------------------
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  date date not null,
  description text not null,
  category text not null check (
    category in ('mercado', 'acougue', 'ifood', 'lazer', 'transporte', 'saude', 'outros')
  ),
  amount numeric(12, 2) not null check (amount >= 0),
  paid_by text not null check (paid_by in ('jo', 'joao', 'casal')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists expenses_household_idx on expenses (household_id);
create index if not exists expenses_date_idx on expenses (date);

-- ---------------------------------------------------------------------------
-- incomes: rendas do casal. Benefícios (vale, flash, iFood) ficam marcados
-- com is_benefit = true e nunca entram no cálculo da sobra em dinheiro.
-- ---------------------------------------------------------------------------
create table if not exists incomes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  owner text not null check (owner in ('jo', 'joao', 'casal')),
  amount numeric(12, 2) not null check (amount >= 0),
  day int not null check (day between 1 and 31),
  kind text not null check (kind in ('fixa', 'incerta', 'temporaria')),
  -- A partir de qual mês uma renda incerta se torna um interruptor no simulador.
  uncertain_from date,
  -- Último mês em que a renda temporária/incerta ainda é recebida.
  end_month date,
  is_benefit boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists incomes_household_idx on incomes (household_id);

alter table expenses enable row level security;
alter table incomes enable row level security;

create policy "expenses: membros leem" on expenses
  for select using (is_household_member(household_id));
create policy "expenses: membros inserem" on expenses
  for insert with check (is_household_member(household_id));
create policy "expenses: membros atualizam" on expenses
  for update using (is_household_member(household_id));
create policy "expenses: membros excluem" on expenses
  for delete using (is_household_member(household_id));

create policy "incomes: membros leem" on incomes
  for select using (is_household_member(household_id));
create policy "incomes: membros inserem" on incomes
  for insert with check (is_household_member(household_id));
create policy "incomes: membros atualizam" on incomes
  for update using (is_household_member(household_id));
create policy "incomes: membros excluem" on incomes
  for delete using (is_household_member(household_id));
