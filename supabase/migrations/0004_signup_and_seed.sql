-- ---------------------------------------------------------------------------
-- seed_household: carrega os dados de exemplo (contas fixas, rendas e os dois
-- primeiros gastos variáveis) de dezembro/2026, usados na primeira vez que um
-- household é criado. Todos os valores continuam 100% editáveis pelo app.
-- ---------------------------------------------------------------------------
create or replace function seed_household(target_household_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into bills (household_id, name, category, owner, due_day, expected_amount, active, end_month)
  values
    (target_household_id, 'Tia Lídia (cartão)',      'cartoes',             'casal', 5,  496.12, true, null),
    (target_household_id, 'Faculdade Jô',             'educacao',            'jo',    6,  172.20, true, null),
    (target_household_id, 'Mercado Pago (cartão)',    'cartoes',             'casal', 7,  496.72, true, null),
    (target_household_id, 'Energia',                  'moradia',             'casal', 8,  281.28, true, null),
    (target_household_id, 'Nubank Jô',                'cartoes',             'jo',    9,  759.65, true, null),
    (target_household_id, 'Aluguel',                  'moradia',             'casal', 10, 1100.00, true, null),
    (target_household_id, 'Condomínio',                'moradia',             'casal', 10, 335.00, true, null),
    (target_household_id, 'Vivo Jô',                  'telefonia_internet',  'jo',    10, 71.00, true, null),
    (target_household_id, 'Algar (internet casa)',    'telefonia_internet',  'casal', 12, 152.00, true, null),
    (target_household_id, 'PicPay (cartão)',          'cartoes',             'casal', 15, 300.00, true, null),
    (target_household_id, 'Empréstimo Mercado Pago',  'emprestimos',         'casal', 16, 120.95, true, null),
    (target_household_id, 'C&A',                       'outros',              'jo',    20, 52.01, true, null),
    (target_household_id, 'Shopee Jô',                'outros',              'jo',    20, 80.00, true, null),
    (target_household_id, 'Vivo João',                'telefonia_internet',  'joao',  6,  83.70, true, null),
    (target_household_id, 'Faculdade João',           'educacao',            'joao',  8,  87.71, true, null),
    (target_household_id, 'Nubank João',              'cartoes',             'joao',  8,  400.00, true, null),
    (target_household_id, 'Inglês João',              'educacao',            'joao',  10, 199.00, true, null);

  insert into incomes (household_id, name, owner, amount, day, kind, uncertain_from, end_month, is_benefit)
  values
    (target_household_id, 'Salário João (parte 1)', 'joao', 2000.00, 5,  'fixa',       null,         null,         false),
    (target_household_id, 'Salário João (parte 2)', 'joao', 1600.00, 20, 'fixa',       null,         null,         false),
    (target_household_id, 'Vértice (parte 1)',       'jo',   1000.00, 25, 'incerta',    '2027-01-01', null,         false),
    (target_household_id, 'Vértice (parte 2)',       'jo',   800.00,  28, 'incerta',    '2027-01-01', null,         false),
    (target_household_id, 'Wolaci',                  'jo',   650.00,  10, 'fixa',       null,         null,         false),
    (target_household_id, 'Seguro',                  'jo',   1800.00, 15, 'temporaria', null,         '2026-12-01', false),
    (target_household_id, 'Vale',                     'casal', 720.00,  1,  'fixa',       null,         null,         true),
    (target_household_id, 'iFood',                   'casal', 1890.00, 1,  'fixa',       null,         null,         true);

  insert into expenses (household_id, date, description, category, amount, paid_by)
  values
    (target_household_id, '2026-12-02', 'Mercado do mês', 'mercado', 600.00, 'casal'),
    (target_household_id, '2026-12-03', 'Açougue do mês', 'acougue', 320.00, 'casal');
end;
$$;

grant execute on function seed_household(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- handle_new_user: ao se cadastrar, o usuário entra no household do convite
-- pendente endereçado ao seu e-mail (se existir) ou cria um household novo,
-- já com os dados de exemplo.
-- ---------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  pending_invite household_invites%rowtype;
  new_household_id uuid;
begin
  select * into pending_invite
  from household_invites
  where lower(email) = lower(new.email)
    and accepted_at is null
  order by created_at
  limit 1;

  if found then
    insert into household_members (household_id, user_id, display_name)
    values (pending_invite.household_id, new.id, null);

    update household_invites
    set accepted_at = now()
    where id = pending_invite.id;
  else
    insert into households (name) values ('Nosso lar')
    returning id into new_household_id;

    insert into household_members (household_id, user_id, display_name)
    values (new_household_id, new.id, null);

    perform seed_household(new_household_id);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
