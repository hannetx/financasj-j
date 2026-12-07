-- Extensão usada para gerar UUIDs.
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- households: a "casa" do casal. Todos os dados financeiros pertencem a um
-- household, nunca a um usuário individual.
-- ---------------------------------------------------------------------------
create table if not exists households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nosso lar',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- household_members: quem pertence a qual household. No máximo os dois
-- membros do casal, mas a tabela não impõe esse limite tecnicamente.
-- ---------------------------------------------------------------------------
create table if not exists household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  unique (household_id, user_id),
  unique (user_id) -- cada usuário pertence a apenas um household
);

-- ---------------------------------------------------------------------------
-- household_invites: convite pendente para o parceiro entrar no household.
-- Quando o e-mail convidado se cadastra, o trigger de signup o associa
-- automaticamente ao household do convite.
-- ---------------------------------------------------------------------------
create table if not exists household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  email text not null,
  invited_by uuid references auth.users (id),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (household_id, email)
);

create index if not exists household_invites_email_idx on household_invites (lower(email));

-- ---------------------------------------------------------------------------
-- Função auxiliar: o usuário autenticado pertence a este household?
-- SECURITY DEFINER para poder ser usada dentro das políticas de RLS das
-- tabelas sem recursão (a política de household_members não pode chamar a
-- si mesma via RLS comum).
-- ---------------------------------------------------------------------------
create or replace function is_household_member(target_household_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from household_members m
    where m.household_id = target_household_id
      and m.user_id = auth.uid()
  );
$$;

grant execute on function is_household_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table households enable row level security;
alter table household_members enable row level security;
alter table household_invites enable row level security;

create policy "households: membros leem" on households
  for select using (is_household_member(id));

create policy "households: membros atualizam" on households
  for update using (is_household_member(id));

-- Inserção de households só acontece via trigger de signup (SECURITY DEFINER),
-- por isso não há policy de insert para o usuário comum.

create policy "household_members: membros leem o próprio household" on household_members
  for select using (is_household_member(household_id));

create policy "household_invites: membros leem convites do household" on household_invites
  for select using (
    is_household_member(household_id) or lower(email) = lower(auth.email())
  );

create policy "household_invites: membros criam convites" on household_invites
  for insert with check (is_household_member(household_id));

create policy "household_invites: membros cancelam convites" on household_invites
  for delete using (is_household_member(household_id));
