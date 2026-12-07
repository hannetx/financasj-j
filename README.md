# Finanças J&J

App web de finanças pessoais para um casal (Jô e João), com cara de aplicativo de banco digital,
mobile first e também confortável no desktop. Substitui a planilha de gastos fixos: mostra quanto
entra, quanto sai, quanto sobra de verdade no mês e o que vence nos próximos dias.

## Stack

- [Vite](https://vite.dev/) + React + TypeScript (strict)
- Tailwind CSS v4 + componentes no estilo shadcn/ui (Radix UI por baixo)
- React Router
- TanStack Query para dados remotos
- Supabase (Postgres + Auth + Row Level Security) como backend
- Recharts para os gráficos
- Vitest para os testes
- Deploy pensado para a Vercel (`vercel.json` com rewrite de SPA incluso)

## Estrutura do projeto

```
src/
  lib/finance.ts        funções puras de cálculo financeiro (sobra, vencimentos, projeção…)
  lib/finance.test.ts   testes dessas funções com os dados de exemplo
  lib/api.ts             acesso a dados (Supabase) e conversão de tipos
  lib/supabase.ts        cliente Supabase
  hooks/useFinance.ts    hooks do TanStack Query (consultas e mutações)
  context/                autenticação, mês selecionado, tema (claro/escuro), diálogo de lançamento
  components/ui/          primitivos de interface (botão, card, diálogo, switch…)
  components/             componentes maiores reutilizados pelas telas
  pages/                   cada tela do app (Início, Contas, Calendário, Projeção, Por pessoa,
                           Rendas, Gastos, Mais)
supabase/migrations/      schema SQL, RLS, trigger de cadastro e carga inicial de exemplo
```

## 1. Criar o projeto no Supabase

1. Crie uma conta em [supabase.com](https://supabase.com) e clique em **New project**.
2. Escolha um nome (ex.: `financas-jj`), uma senha de banco de dados e a região mais próxima.
3. Aguarde o projeto ficar pronto (leva cerca de 1–2 minutos).
4. Em **Project Settings → API**, anote:
   - **Project URL** → vai em `VITE_SUPABASE_URL`
   - **anon public key** → vai em `VITE_SUPABASE_ANON_KEY`
5. Em **Authentication → Providers**, confirme que o login por **E-mail** está habilitado
   (vem habilitado por padrão). Se preferir pular a confirmação por e-mail durante os testes,
   desative "Confirm email" em **Authentication → Settings**.

## 2. Aplicar as migrations

As migrations estão em `supabase/migrations/`, em ordem:

1. `0001_households.sql` — households, membros, convites e a função `is_household_member`
2. `0002_bills.sql` — contas fixas e seus lançamentos mensais
3. `0003_expenses_incomes.sql` — gastos variáveis e rendas
4. `0004_signup_and_seed.sql` — carga de exemplo e o trigger que roda no cadastro

Duas formas de aplicar:

**Opção A — Supabase CLI** (recomendada)

```bash
npm install -g supabase
supabase login
supabase link --project-ref <ref-do-seu-projeto>
supabase db push
```

**Opção B — colar no SQL Editor**

No painel do Supabase, abra **SQL Editor** e execute o conteúdo de cada arquivo, na ordem acima,
um de cada vez (`0001` → `0002` → `0003` → `0004`).

## 3. Configurar as variáveis de ambiente

Copie o arquivo de exemplo e preencha com os valores do seu projeto:

```bash
cp .env.example .env
```

```
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

O `.env` nunca é commitado (está no `.gitignore`). Nenhuma chave fica no código-fonte.

## 4. Rodar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`. Na primeira vez, clique em **Criar conta**, informe e-mail e senha —
isso cria automaticamente o household ("casa financeira") do casal e já carrega os dados de
exemplo de dezembro/2026 (contas fixas, rendas e os dois gastos variáveis do mês).

### Convidar o parceiro

Dentro do app, vá em **Mais → Convidar parceiro** e informe o e-mail da outra pessoa. Quando esse
e-mail se cadastrar (tela de **Criar conta**), o trigger de banco de dados o associa
automaticamente ao mesmo household, com acesso aos mesmos dados — sem precisar de nenhum passo
manual adicional.

### Outros comandos

```bash
npm run test       # roda os testes (Vitest) uma vez
npm run test:watch # roda os testes em modo observação
npm run lint       # oxlint
npm run build      # typecheck (tsc) + build de produção (Vite)
npm run preview    # serve o build de produção localmente
```

## 5. Publicar na Vercel

1. Suba o repositório para o GitHub (ou outro Git remoto).
2. Em [vercel.com](https://vercel.com), importe o repositório.
3. Framework preset: **Vite** (detectado automaticamente).
4. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os
   mesmos valores do seu `.env`.
5. Deploy. O `vercel.json` já inclui o rewrite necessário para que todas as rotas da SPA
   (ex.: `/contas`, `/calendario`) funcionem corretamente ao recarregar a página.

## Regras de cálculo

Todas as regras de cálculo financeiro vivem em `src/lib/finance.ts`, como funções puras, testadas
em `src/lib/finance.test.ts` (rode `npm run test` para ver todas passando). Resumo:

- **Sobra do mês** = rendas em dinheiro ativas no mês − (contas fixas ativas + gastos variáveis).
  O sinal nunca é invertido: positivo aparece em verde, negativo em vermelho.
- **Benefícios** (vale, flash, iFood) nunca entram nessa conta; aparecem separados.
- **Valor de uma conta no mês**: usa o lançamento real daquele mês se existir; senão, o valor
  previsto.
- **`end_month`** em uma conta ou renda temporária faz com que ela pare de contar nos meses
  seguintes (ela ainda conta no próprio mês de término).
- **Renda incerta**: conta normalmente até o mês de `uncertain_from` (exclusive); a partir dele,
  vira um interruptor liga/desliga no simulador da Projeção (ligado por padrão).
- **Gasto variável estimado** (usado na Projeção, para meses futuros sem lançamentos): média dos
  gastos reais dos últimos 3 meses que tiverem lançamento.
- **Dia de vencimento**: se o dia não existe no mês (ex.: dia 31 em fevereiro), cai no último dia
  do mês.

## Decisões tomadas de forma autônoma

Como pedido, aqui vão as decisões que tomei sem uma instrução explícita, pela opção mais simples:

- **Exclusão de contas/gastos/rendas**: usa uma confirmação simples do navegador
  (`window.confirm`), em vez de um diálogo de confirmação dedicado.
- **Categoria de "C&A" e "Shopee Jô"**: como o enunciado não marcou essas duas contas como
  "(cartão)", categorizei como **Outros**.
- **Calendário / Fluxo do mês**: mostra vencimentos de contas e entradas de renda em dinheiro
  (é sobre isso que o enunciado pede — "o que vence antes/depois de cada entrada de dinheiro").
  Gastos variáveis não entram nessa lista de fluxo diário, só no total do mês no Início.
- **Projeção**: os "próximos 3 meses" são contados a partir do mês atual do sistema (não do mês
  selecionado no seletor do Início/Contas), já que a tela de Projeção tem seu próprio propósito
  (olhar para a frente) independente do mês que se está revisando em outras telas.
- **Simulador de cenários**: um interruptor por renda (não um por renda por mês) — ligar/desligar
  afeta igualmente os três meses mostrados, simulando "essa renda não se confirma daqui pra
  frente".
- **Nome do household**: criado automaticamente como "Nosso lar" (editável futuramente, hoje fixo
  na criação); pensado para não exigir mais uma pergunta no cadastro.
- **Confirmação de e-mail no Supabase Auth**: deixei como vem por padrão no Supabase (ativada).
  Para testar mais rápido sem configurar SMTP, pode ser desativada em
  **Authentication → Settings → Confirm email**.

## Segurança

- Nenhum dado de cartão ou conta bancária é solicitado ou armazenado — só nome, categoria,
  responsável, dia de vencimento e valor.
- Todas as tabelas têm Row Level Security habilitada: cada household só enxerga seus próprios
  dados, verificado por uma função `is_household_member` chamada nas políticas.
- As chaves do Supabase ficam só em variáveis de ambiente (`.env`, nunca commitado).
