# Finanças J&J

App web de finanças pessoais para um casal (Jô e João), com cara de aplicativo de banco digital,
mobile first e também confortável no desktop. Substitui a planilha de gastos fixos: mostra quanto
entra, quanto sai, quanto sobra de verdade no mês e o que vence nos próximos dias.

Não tem login nem servidor: tudo é editado direto nas telas, em tabelas no estilo planilha, e fica
salvo no navegador do próprio aparelho. Para levar os dados para outro celular/computador, ou só
para ter uma cópia de segurança, dá para exportar e importar um arquivo Excel (`.xlsx`).

## Stack

- [Vite](https://vite.dev/) + React + TypeScript (strict)
- Tailwind CSS v4 + componentes no estilo shadcn/ui (Radix UI por baixo)
- React Router
- Armazenamento local no navegador (`localStorage`), sem backend
- [SheetJS (`xlsx`)](https://sheetjs.com/) para exportar/importar os dados em Excel
- Recharts para os gráficos
- Vitest para os testes
- Deploy pensado para a Vercel (`vercel.json` com rewrite de SPA incluso)

## Estrutura do projeto

```
src/
  lib/finance.ts         funções puras de cálculo financeiro (sobra, vencimentos, projeção…)
  lib/finance.test.ts    testes dessas funções com os dados de exemplo
  lib/seed.ts             dados de exemplo (dezembro/2026) usados na primeira carga e no "restaurar"
  context/DataContext.tsx fonte de dados do app: lê/grava no localStorage, exporta/importa Excel
  hooks/useFinance.ts     camada fina sobre o DataContext (mesmo formato de mutações das telas)
  context/                mês selecionado, tema (claro/escuro), diálogo de lançamento rápido
  components/ui/          primitivos de interface (botão, card, diálogo, switch, células de tabela…)
  components/             componentes maiores reutilizados pelas telas
  pages/                  cada tela do app (Início, Contas, Calendário, Projeção, Por pessoa,
                          Rendas, Gastos, Mais)
```

## Rodar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`. Não precisa criar conta nem configurar nada: o app já abre com os
dados de exemplo de dezembro/2026 (contas fixas, rendas e os dois gastos variáveis do mês),
prontos para editar.

### Onde ficam os dados

Tudo é salvo em `localStorage`, no navegador em que o app está aberto — não existe um servidor
guardando nada. Isso quer dizer:

- Os dados continuam lá da próxima vez que você abrir o app **no mesmo navegador, no mesmo
  aparelho**.
- Eles **não aparecem sozinhos** em outro celular/computador, nem sobrevivem a limpar os dados do
  navegador.

Por isso a tela **Mais** tem:

- **Exportar para Excel (.xlsx)** — baixa um arquivo com todas as contas, rendas, gastos e
  lançamentos do mês, em planilhas separadas.
- **Importar de um Excel (.xlsx)** — lê esse mesmo arquivo de volta e substitui os dados atuais por
  ele (é assim que se leva os dados para outro aparelho, ou se restaura um backup).
- **Restaurar dados de exemplo** — volta para a carga inicial de dezembro/2026.

### Editando os dados

As telas **Contas**, **Rendas** e **Gastos** funcionam como uma planilha: cada linha é um item e
cada célula é editável direto (nome, categoria, responsável, valores, datas, status, ativo/inativo
etc.), sem precisar abrir um formulário separado. "Nova conta"/"Nova renda"/"Novo gasto" adiciona
uma linha em branco para preencher; o ícone de lixeira exclui a linha.

### Outros comandos

```bash
npm run test       # roda os testes (Vitest) uma vez
npm run test:watch # roda os testes em modo observação
npm run lint       # oxlint
npm run build      # typecheck (tsc) + build de produção (Vite)
npm run preview    # serve o build de produção localmente
```

## Publicar na Vercel

1. Suba o repositório para o GitHub (ou outro Git remoto).
2. Em [vercel.com](https://vercel.com), importe o repositório.
3. Framework preset: **Vite** (detectado automaticamente).
4. Deploy — não precisa configurar nenhuma variável de ambiente. O `vercel.json` já inclui o
   rewrite necessário para que todas as rotas da SPA (ex.: `/contas`, `/calendario`) funcionem
   corretamente ao recarregar a página.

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

- **Sem backend/login**: a pedido, o app passou a guardar tudo localmente no navegador, sem
  Supabase nem nenhum servidor. A "sincronização entre Jô e João" vira manual, via exportar/importar
  Excel, em vez de automática por conta compartilhada.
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
- **Formato do arquivo de import/export**: um `.xlsx` com 4 planilhas (Contas, Rendas, Gastos,
  LancamentosContas), usando os mesmos nomes de campo do app; importar substitui os dados atuais
  por completo, pela opção mais simples e previsível.

## Segurança

- Nenhum dado de cartão ou conta bancária é solicitado ou armazenado — só nome, categoria,
  responsável, dia de vencimento e valor.
- Os dados nunca saem do navegador por conta própria: não há envio para nenhum servidor. O único
  jeito de os dados saírem do aparelho é o próprio usuário exportando o arquivo Excel.
