-- ---------------------------------------------------------------------------
-- bills: contas fixas.
-- ---------------------------------------------------------------------------
create table if not exists bills (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  category text not null check (
    category in ('moradia', 'cartoes', 'emprestimos', 'educacao', 'telefonia_internet', 'outros')
  ),
  owner text not null check (owner in ('jo', 'joao', 'casal')),
  due_day int not null check (due_day between 1 and 31),
  expected_amount numeric(12, 2) not null check (expected_amount >= 0),
  active boolean not null default true,
  -- Último mês (1º dia do mês) em que a conta ainda é cobrada. Usado para
  -- parcelas e empréstimos com fim previsto. Nulo = sem data de término.
  end_month date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bills_household_idx on bills (household_id);

-- ---------------------------------------------------------------------------
-- bill_entries: lançamento mensal real de uma conta fixa (valor pago e status).
-- Único por conta + mês.
-- ---------------------------------------------------------------------------
create table if not exists bill_entries (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references bills (id) on delete cascade,
  month date not null, -- sempre o dia 1 do mês
  amount numeric(12, 2) not null check (amount >= 0),
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bill_id, month)
);

create index if not exists bill_entries_bill_idx on bill_entries (bill_id);
create index if not exists bill_entries_month_idx on bill_entries (month);

alter table bills enable row level security;
alter table bill_entries enable row level security;

create policy "bills: membros leem" on bills
  for select using (is_household_member(household_id));
create policy "bills: membros inserem" on bills
  for insert with check (is_household_member(household_id));
create policy "bills: membros atualizam" on bills
  for update using (is_household_member(household_id));
create policy "bills: membros excluem" on bills
  for delete using (is_household_member(household_id));

create policy "bill_entries: membros leem" on bill_entries
  for select using (
    exists (select 1 from bills b where b.id = bill_entries.bill_id and is_household_member(b.household_id))
  );
create policy "bill_entries: membros inserem" on bill_entries
  for insert with check (
    exists (select 1 from bills b where b.id = bill_entries.bill_id and is_household_member(b.household_id))
  );
create policy "bill_entries: membros atualizam" on bill_entries
  for update using (
    exists (select 1 from bills b where b.id = bill_entries.bill_id and is_household_member(b.household_id))
  );
create policy "bill_entries: membros excluem" on bill_entries
  for delete using (
    exists (select 1 from bills b where b.id = bill_entries.bill_id and is_household_member(b.household_id))
  );
