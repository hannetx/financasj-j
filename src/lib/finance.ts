// Funções puras de cálculo financeiro. Sem efeitos colaterais, sem I/O.
// Datas de mês (`MonthKey`) são sempre strings 'YYYY-MM'.

import type {
  Bill,
  BillEntry,
  Expense,
  Income,
  IncomeEntry,
  MonthKey,
  Owner,
} from '../types/domain';

// ---------------------------------------------------------------------------
// Utilidades de mês e data
// ---------------------------------------------------------------------------

/** Retorna o MonthKey ('YYYY-MM') de uma data ISO ('YYYY-MM-DD') ou Date. */
export function dateToMonthKey(date: string | Date): MonthKey {
  if (typeof date === 'string') return date.slice(0, 7);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function monthKeyOf(year: number, month1to12: number): MonthKey {
  return `${year}-${String(month1to12).padStart(2, '0')}`;
}

export function splitMonthKey(month: MonthKey): { year: number; month: number } {
  const [y, m] = month.split('-').map(Number);
  return { year: y, month: m };
}

/** Número de dias do mês informado. */
export function daysInMonth(month: MonthKey): number {
  const { year, month: m } = splitMonthKey(month);
  return new Date(year, m, 0).getDate();
}

/** Soma (ou subtrai) meses a um MonthKey. */
export function addMonths(month: MonthKey, delta: number): MonthKey {
  const { year, month: m } = splitMonthKey(month);
  const total = year * 12 + (m - 1) + delta;
  const newYear = Math.floor(total / 12);
  const newMonth = (total % 12) + 1;
  return monthKeyOf(newYear, newMonth);
}

/** Dia de vencimento efetivo no mês: se o dia não existe (ex.: 31 em fev), cai no último dia do mês. */
export function effectiveDueDay(dueDay: number, month: MonthKey): number {
  return Math.min(dueDay, daysInMonth(month));
}

/** Data (ISO 'YYYY-MM-DD') de vencimento de um dia no mês, já ajustada. */
export function dueDateInMonth(dueDay: number, month: MonthKey): string {
  const day = effectiveDueDay(dueDay, month);
  return `${month}-${String(day).padStart(2, '0')}`;
}

export function currentMonthKey(): MonthKey {
  return dateToMonthKey(new Date());
}

export function compareMonthKeys(a: MonthKey, b: MonthKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Diferença em dias entre duas datas ISO 'YYYY-MM-DD' (b - a). */
export function diffInDays(a: string, b: string): number {
  const da = new Date(a + 'T00:00:00');
  const db = new Date(b + 'T00:00:00');
  return Math.round((db.getTime() - da.getTime()) / 86400000);
}

export function formatMonthLabel(month: MonthKey): string {
  const { year, month: m } = splitMonthKey(month);
  const nomes = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  return `${nomes[m - 1]} de ${year}`;
}

// ---------------------------------------------------------------------------
// Valores em reais
// ---------------------------------------------------------------------------

/**
 * Converte texto digitado pelo usuário em número.
 * Entende formato brasileiro ("1.100,50"), sem separador de milhar ("1100,50")
 * e inteiros simples ("80").
 */
export function parseAmount(input: string): number {
  let s = input.trim();
  if (s === '') return 0;
  s = s.replace(/[^\d,.-]/g, '');
  if (s.includes(',')) {
    // vírgula é o separador decimal: remove pontos de milhar e troca , por .
    s = s.replace(/\./g, '').replace(',', '.');
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

/** Formata número para "R$ 1.100,50". */
export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// ---------------------------------------------------------------------------
// Contas fixas
// ---------------------------------------------------------------------------

/** Uma conta está ativa num mês se `active` e, se houver `endMonth`, o mês não for posterior a ele. */
export function isBillActiveInMonth(bill: Bill, month: MonthKey): boolean {
  if (!bill.active) return false;
  if (bill.endMonth && compareMonthKeys(month, bill.endMonth) > 0) return false;
  return true;
}

/**
 * Valor de uma conta no mês: usa o lançamento real desse mês se existir; senão,
 * repete o valor do lançamento real mais recente anterior (o valor "pega" até
 * ser alterado de novo) — a não ser que `carryForward` seja `false`, caso em que
 * um mês sem lançamento próprio não herda o de um mês anterior (fica 0, "sem
 * valor definido"). Se a conta ainda não tem nenhum lançamento, usa o valor
 * informado na criação da conta (isso vale mesmo com `carryForward: false` —
 * é o valor base da conta, não uma repetição).
 */
export function billAmountForMonth(
  bill: Bill,
  month: MonthKey,
  entries: BillEntry[],
): number {
  const entry = entries.find((e) => e.billId === bill.id && e.month === month);
  if (entry) return entry.amount;

  const priorEntries = entries
    .filter((e) => e.billId === bill.id && compareMonthKeys(e.month, month) < 0)
    .sort((a, b) => compareMonthKeys(b.month, a.month));
  if (priorEntries.length > 0) {
    return bill.carryForward === false ? 0 : priorEntries[0].amount;
  }

  return bill.expectedAmount;
}

/** Verdadeiro quando o mês não tem lançamento próprio nem valor herdado (ver `billAmountForMonth`). */
export function billHasNoValueForMonth(
  bill: Bill,
  month: MonthKey,
  entries: BillEntry[],
): boolean {
  if (bill.carryForward === false) {
    const hasExact = entries.some((e) => e.billId === bill.id && e.month === month);
    if (hasExact) return false;
    return entries.some((e) => e.billId === bill.id && compareMonthKeys(e.month, month) < 0);
  }
  return false;
}

export function billStatusForMonth(
  bill: Bill,
  month: MonthKey,
  entries: BillEntry[],
): 'pendente' | 'pago' {
  const entry = entries.find((e) => e.billId === bill.id && e.month === month);
  return entry?.status ?? 'pendente';
}

export function totalFixedForMonth(
  bills: Bill[],
  entries: BillEntry[],
  month: MonthKey,
  filter?: (bill: Bill) => boolean,
): number {
  return bills
    .filter((b) => isBillActiveInMonth(b, month) && (!filter || filter(b)))
    .reduce((sum, b) => sum + billAmountForMonth(b, month, entries), 0);
}

export function totalPaidForMonth(
  bills: Bill[],
  entries: BillEntry[],
  month: MonthKey,
): number {
  return bills
    .filter((b) => isBillActiveInMonth(b, month))
    .filter((b) => billStatusForMonth(b, month, entries) === 'pago')
    .reduce((sum, b) => sum + billAmountForMonth(b, month, entries), 0);
}

export function totalPendingForMonth(
  bills: Bill[],
  entries: BillEntry[],
  month: MonthKey,
): number {
  return bills
    .filter((b) => isBillActiveInMonth(b, month))
    .filter((b) => billStatusForMonth(b, month, entries) === 'pendente')
    .reduce((sum, b) => sum + billAmountForMonth(b, month, entries), 0);
}

export interface UpcomingBill {
  bill: Bill;
  dueDate: string;
  amount: number;
  overdue: boolean;
  daysUntil: number;
}

/**
 * Contas que vencem nos próximos `windowDays` dias a partir de `referenceDate`,
 * incluindo as atrasadas do mês corrente. Contas já pagas não aparecem.
 */
export function getUpcomingBills(
  bills: Bill[],
  entries: BillEntry[],
  referenceDate: string,
  windowDays = 7,
): UpcomingBill[] {
  const month = dateToMonthKey(referenceDate);
  const result: UpcomingBill[] = [];

  for (const bill of bills) {
    if (!isBillActiveInMonth(bill, month)) continue;
    if (billStatusForMonth(bill, month, entries) === 'pago') continue;

    const dueDate = dueDateInMonth(bill.dueDay, month);
    const daysUntil = diffInDays(referenceDate, dueDate);
    const overdue = daysUntil < 0;

    if (overdue || daysUntil <= windowDays) {
      result.push({
        bill,
        dueDate,
        amount: billAmountForMonth(bill, month, entries),
        overdue,
        daysUntil,
      });
    }
  }

  return result.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export interface MonthBillChecklistItem {
  bill: Bill;
  dueDate: string;
  amount: number;
  status: 'pendente' | 'pago';
  noValueYet: boolean;
}

/**
 * Todas as contas ativas do mês (pagas e pendentes), em ordem de dia de
 * vencimento — pensado pra um checklist de "ir clicando em pagar" seguindo a
 * cronologia do mês, igual ao mapeamento que a planilha usava.
 */
export function getMonthBillsChecklist(
  bills: Bill[],
  entries: BillEntry[],
  month: MonthKey,
): MonthBillChecklistItem[] {
  const result: MonthBillChecklistItem[] = [];

  for (const bill of bills) {
    if (!isBillActiveInMonth(bill, month)) continue;

    result.push({
      bill,
      dueDate: dueDateInMonth(bill.dueDay, month),
      amount: billAmountForMonth(bill, month, entries),
      status: billStatusForMonth(bill, month, entries),
      noValueYet: billHasNoValueForMonth(bill, month, entries),
    });
  }

  return result.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.bill.name.localeCompare(b.bill.name));
}

// ---------------------------------------------------------------------------
// Rendas
// ---------------------------------------------------------------------------

/**
 * Uma renda só se torna um "interruptor" (liga/desliga) no simulador quando:
 * - é temporária (pode ser desligada em qualquer mês em que estiver ativa), ou
 * - é incerta E o mês é igual ou posterior a `uncertainFrom`.
 * Antes disso, uma renda incerta é tratada como certa (conta normalmente).
 */
/**
 * Valor de uma renda no mês: usa o lançamento real desse mês se existir; senão,
 * repete o valor do lançamento real mais recente anterior (o valor "pega" até
 * ser alterado de novo); se a renda ainda não tem nenhum lançamento, usa o
 * valor informado na criação dela. Mesma lógica de `billAmountForMonth`, útil
 * pra rendas variáveis (ex.: cashback de cartão) sem afetar meses já lançados.
 */
export function incomeAmountForMonth(
  income: Income,
  month: MonthKey,
  entries: IncomeEntry[],
): number {
  const entry = entries.find((e) => e.incomeId === income.id && e.month === month);
  if (entry) return entry.amount;

  const priorEntries = entries
    .filter((e) => e.incomeId === income.id && compareMonthKeys(e.month, month) < 0)
    .sort((a, b) => compareMonthKeys(b.month, a.month));
  if (priorEntries.length > 0) return priorEntries[0].amount;

  return income.amount;
}

export function isIncomeToggleable(income: Income, month: MonthKey): boolean {
  if (income.kind === 'temporaria') return true;
  if (income.kind === 'incerta' && income.uncertainFrom) {
    return compareMonthKeys(month, income.uncertainFrom) >= 0;
  }
  return false;
}

/**
 * Renda ativa no mês. `toggles` mapeia incomeId -> ligado(true)/desligado(false)
 * e só é consultado quando a renda é "toggleable" naquele mês (ver `isIncomeToggleable`).
 * Sem toggle explícito, o padrão é ligado (true).
 */
export function isIncomeActiveInMonth(
  income: Income,
  month: MonthKey,
  toggles: Record<string, boolean> = {},
): boolean {
  if (income.endMonth && compareMonthKeys(month, income.endMonth) > 0) return false;
  if (isIncomeToggleable(income, month)) {
    return toggles[income.id] ?? true;
  }
  return true;
}

export function totalIncomeCashForMonth(
  incomes: Income[],
  incomeEntries: IncomeEntry[],
  month: MonthKey,
  toggles: Record<string, boolean> = {},
): number {
  return incomes
    .filter((i) => !i.isBenefit)
    .filter((i) => isIncomeActiveInMonth(i, month, toggles))
    .reduce((sum, i) => sum + incomeAmountForMonth(i, month, incomeEntries), 0);
}

export function totalBenefitsForMonth(
  incomes: Income[],
  incomeEntries: IncomeEntry[],
  month: MonthKey,
  toggles: Record<string, boolean> = {},
): number {
  return incomes
    .filter((i) => i.isBenefit)
    .filter((i) => isIncomeActiveInMonth(i, month, toggles))
    .reduce((sum, i) => sum + incomeAmountForMonth(i, month, incomeEntries), 0);
}

// ---------------------------------------------------------------------------
// Gastos variáveis
// ---------------------------------------------------------------------------

export function totalVariableForMonth(
  expenses: Expense[],
  month: MonthKey,
  filter?: (expense: Expense) => boolean,
): number {
  return expenses
    .filter((e) => dateToMonthKey(e.date) === month && (!filter || filter(e)))
    .reduce((sum, e) => sum + e.amount, 0);
}

/** Meses (anteriores a `month`) que possuem algum gasto variável lançado, mais recentes primeiro. */
function monthsWithExpenseData(expenses: Expense[], beforeMonth: MonthKey): MonthKey[] {
  const months = new Set<MonthKey>();
  for (const e of expenses) {
    const m = dateToMonthKey(e.date);
    if (compareMonthKeys(m, beforeMonth) < 0) months.add(m);
  }
  return [...months].sort().reverse();
}

/** Estimativa de gasto variável = média dos últimos 3 meses com lançamentos reais antes de `month`. */
export function estimateVariableForMonth(expenses: Expense[], month: MonthKey): number {
  const months = monthsWithExpenseData(expenses, month).slice(0, 3);
  if (months.length === 0) return 0;
  const total = months.reduce(
    (sum, m) => sum + totalVariableForMonth(expenses, m),
    0,
  );
  return total / months.length;
}

/**
 * Gasto variável a considerar no mês: se já existem lançamentos reais no mês, usa a soma real;
 * senão (mês futuro sem lançamentos), usa a estimativa pela média dos últimos 3 meses.
 */
export function getVariableForMonth(expenses: Expense[], month: MonthKey): number {
  const real = totalVariableForMonth(expenses, month);
  const hasRealData = expenses.some((e) => dateToMonthKey(e.date) === month);
  return hasRealData ? real : estimateVariableForMonth(expenses, month);
}

// ---------------------------------------------------------------------------
// Sobra do mês
// ---------------------------------------------------------------------------

export interface MonthSummary {
  month: MonthKey;
  incomeCash: number;
  benefits: number;
  fixedTotal: number;
  fixedPaid: number;
  fixedPending: number;
  variableTotal: number;
  sobra: number;
}

export interface MonthSummaryOptions {
  /** Toggles de simulação (rendas incertas/temporárias). */
  toggles?: Record<string, boolean>;
  /** Usa a estimativa de variáveis (média 3 meses) em vez do valor real do mês. Útil em projeções. */
  useEstimatedVariable?: boolean;
}

/**
 * Sobra do mês = rendas em dinheiro ativas - (contas fixas ativas + gastos variáveis).
 * Benefícios nunca entram nesta conta. O sinal nunca é invertido: positivo é sobra de verdade,
 * negativo é déficit de verdade.
 */
export function getMonthSummary(
  bills: Bill[],
  entries: BillEntry[],
  expenses: Expense[],
  incomes: Income[],
  incomeEntries: IncomeEntry[],
  month: MonthKey,
  options: MonthSummaryOptions = {},
): MonthSummary {
  const toggles = options.toggles ?? {};
  const incomeCash = totalIncomeCashForMonth(incomes, incomeEntries, month, toggles);
  const benefits = totalBenefitsForMonth(incomes, incomeEntries, month, toggles);
  const fixedTotal = totalFixedForMonth(bills, entries, month);
  const fixedPaid = totalPaidForMonth(bills, entries, month);
  const fixedPending = totalPendingForMonth(bills, entries, month);
  const variableTotal = options.useEstimatedVariable
    ? estimateVariableForMonth(expenses, month)
    : getVariableForMonth(expenses, month);
  const sobra = incomeCash - (fixedTotal + variableTotal);

  return {
    month,
    incomeCash,
    benefits,
    fixedTotal,
    fixedPaid,
    fixedPending,
    variableTotal,
    sobra,
  };
}

// ---------------------------------------------------------------------------
// Por pessoa
// ---------------------------------------------------------------------------

export interface PersonBreakdown {
  bills: Record<Owner, number>;
  incomes: Record<Owner, number>;
}

export function getPersonBreakdown(
  bills: Bill[],
  entries: BillEntry[],
  incomes: Income[],
  incomeEntries: IncomeEntry[],
  month: MonthKey,
  toggles: Record<string, boolean> = {},
): PersonBreakdown {
  const billsByOwner: Record<Owner, number> = { jo: 0, joao: 0, casal: 0 };
  const incomesByOwner: Record<Owner, number> = { jo: 0, joao: 0, casal: 0 };

  for (const bill of bills) {
    if (!isBillActiveInMonth(bill, month)) continue;
    billsByOwner[bill.owner] += billAmountForMonth(bill, month, entries);
  }

  for (const income of incomes) {
    if (income.isBenefit) continue;
    if (!isIncomeActiveInMonth(income, month, toggles)) continue;
    incomesByOwner[income.owner] += incomeAmountForMonth(income, month, incomeEntries);
  }

  return { bills: billsByOwner, incomes: incomesByOwner };
}

// ---------------------------------------------------------------------------
// Categorias (dashboard)
// ---------------------------------------------------------------------------

/** Soma os valores de uma conta no mês nas categorias certas: usa a categoria de cada
 * item da fatura quando há itens detalhados, senão a categoria da própria conta. */
function addBillToCategoryTotals(
  result: Record<string, number>,
  bill: Bill,
  month: MonthKey,
  entries: BillEntry[],
): void {
  if (!isBillActiveInMonth(bill, month)) return;
  const entry = entries.find((e) => e.billId === bill.id && e.month === month);
  if (entry?.items && entry.items.length > 0) {
    for (const item of entry.items) {
      const category = item.category || bill.category;
      result[category] = (result[category] ?? 0) + item.amount;
    }
    return;
  }
  const amount = billAmountForMonth(bill, month, entries);
  result[bill.category] = (result[bill.category] ?? 0) + amount;
}

/** Contas fixas + gastos variáveis por categoria num mês (itens de fatura contam com sua própria categoria). */
export function expensesByCategoryForMonth(
  bills: Bill[],
  entries: BillEntry[],
  expenses: Expense[],
  month: MonthKey,
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const bill of bills) addBillToCategoryTotals(result, bill, month, entries);
  for (const e of expenses) {
    if (dateToMonthKey(e.date) !== month) continue;
    result[e.category] = (result[e.category] ?? 0) + e.amount;
  }
  return result;
}

/** Contas fixas + gastos variáveis por categoria, somados no ano inteiro (jan-dez). */
export function expensesByCategoryForYear(
  bills: Bill[],
  entries: BillEntry[],
  expenses: Expense[],
  year: number,
): Record<string, number> {
  const result: Record<string, number> = {};
  for (let m = 1; m <= 12; m++) {
    addBillsToCategoryTotalsForMonth(result, bills, entries, monthKeyOf(year, m));
  }
  for (const e of expenses) {
    if (!e.date.startsWith(`${year}-`)) continue;
    result[e.category] = (result[e.category] ?? 0) + e.amount;
  }
  return result;
}

function addBillsToCategoryTotalsForMonth(
  result: Record<string, number>,
  bills: Bill[],
  entries: BillEntry[],
  month: MonthKey,
): void {
  for (const bill of bills) addBillToCategoryTotals(result, bill, month, entries);
}

// ---------------------------------------------------------------------------
// Visão anual (dashboard)
// ---------------------------------------------------------------------------

export interface MonthlyIncomeExpense {
  month: MonthKey;
  income: number;
  expense: number;
}

/**
 * Renda em dinheiro e despesa total (contas fixas + gastos variáveis reais) de cada um
 * dos 12 meses de um ano civil (janeiro a dezembro).
 */
export function monthlyIncomeExpenseForYear(
  bills: Bill[],
  entries: BillEntry[],
  expenses: Expense[],
  incomes: Income[],
  incomeEntries: IncomeEntry[],
  year: number,
  toggles: Record<string, boolean> = {},
): MonthlyIncomeExpense[] {
  const result: MonthlyIncomeExpense[] = [];
  for (let m = 1; m <= 12; m++) {
    const month = monthKeyOf(year, m);
    const income = totalIncomeCashForMonth(incomes, incomeEntries, month, toggles);
    const expense = totalFixedForMonth(bills, entries, month) + totalVariableForMonth(expenses, month);
    result.push({ month, income, expense });
  }
  return result;
}

/**
 * Anos disponíveis para navegação: sempre inclui `anchorYear` (normalmente o ano atual)
 * e um ano antes/depois dele, mais qualquer ano com dado real (gasto lançado, lançamento
 * de conta, ou início/fim de renda/conta) fora dessa faixa.
 */
export function getAvailableYears(
  bills: Bill[],
  entries: BillEntry[],
  expenses: Expense[],
  incomes: Income[],
  anchorYear: number,
): number[] {
  const years = new Set<number>([anchorYear - 1, anchorYear, anchorYear + 1]);

  for (const e of expenses) years.add(Number(e.date.slice(0, 4)));
  for (const entry of entries) years.add(splitMonthKey(entry.month).year);
  for (const bill of bills) {
    if (bill.endMonth) years.add(splitMonthKey(bill.endMonth).year);
  }
  for (const income of incomes) {
    if (income.uncertainFrom) years.add(splitMonthKey(income.uncertainFrom).year);
    if (income.endMonth) years.add(splitMonthKey(income.endMonth).year);
  }

  return [...years].sort((a, b) => a - b);
}

// ---------------------------------------------------------------------------
// Fluxo de caixa do mês (Calendário)
// ---------------------------------------------------------------------------

export interface CashFlowEvent {
  day: number;
  type: 'conta' | 'renda';
  label: string;
  amount: number; // sempre positivo; o sinal é dado por `type`
  status?: 'pendente' | 'pago';
}

/**
 * Eventos de caixa do mês (vencimentos de contas + entradas de renda em dinheiro),
 * ordenados por dia. Rendas entram antes de contas no mesmo dia.
 */
export function getCashFlowEvents(
  bills: Bill[],
  entries: BillEntry[],
  incomes: Income[],
  incomeEntries: IncomeEntry[],
  month: MonthKey,
  toggles: Record<string, boolean> = {},
): CashFlowEvent[] {
  const events: CashFlowEvent[] = [];

  for (const income of incomes) {
    if (income.isBenefit) continue;
    if (!isIncomeActiveInMonth(income, month, toggles)) continue;
    events.push({
      day: effectiveDueDay(income.day, month),
      type: 'renda',
      label: income.name,
      amount: incomeAmountForMonth(income, month, incomeEntries),
    });
  }

  for (const bill of bills) {
    if (!isBillActiveInMonth(bill, month)) continue;
    events.push({
      day: effectiveDueDay(bill.dueDay, month),
      type: 'conta',
      label: bill.name,
      amount: billAmountForMonth(bill, month, entries),
      status: billStatusForMonth(bill, month, entries),
    });
  }

  return events.sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    if (a.type !== b.type) return a.type === 'renda' ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
}

export interface HalfMonthFlow {
  income: number;
  bills: number;
  balance: number;
}

export interface SplitDayCashFlow {
  splitDay: number;
  before: HalfMonthFlow;
  after: HalfMonthFlow;
  /**
   * Quanto da sobra de "antes do dia" precisa ficar guardado (não gasto) pra cobrir
   * as contas de "depois do dia" quando a renda daquele bloco não é suficiente.
   * Zero quando o bloco de depois já se sustenta sozinho.
   */
  reserve: number;
}

/**
 * Divide a renda e as contas do mês em dois blocos por dia de vencimento: até
 * `splitDay` (inclusive) e depois dele. Pensado pro caso de salário dividido em
 * duas parcelas no mês (ex.: uma parte antes do dia 20, outra parte no dia 20
 * em diante) — mostra se o que entra em cada bloco cobre o que vence nele, e
 * quanto da sobra de antes precisa ser guardado pra cobrir um possível déficit
 * de depois (quando a 2ª parcela não é suficiente pras contas que vencem nela).
 */
export function getSplitDayCashFlow(
  bills: Bill[],
  entries: BillEntry[],
  incomes: Income[],
  incomeEntries: IncomeEntry[],
  month: MonthKey,
  toggles: Record<string, boolean> = {},
  splitDay = 20,
): SplitDayCashFlow {
  const events = getCashFlowEvents(bills, entries, incomes, incomeEntries, month, toggles);

  const before: HalfMonthFlow = { income: 0, bills: 0, balance: 0 };
  const after: HalfMonthFlow = { income: 0, bills: 0, balance: 0 };

  for (const ev of events) {
    const bucket = ev.day < splitDay ? before : after;
    if (ev.type === 'renda') bucket.income += ev.amount;
    else bucket.bills += ev.amount;
  }

  before.balance = before.income - before.bills;
  after.balance = after.income - after.bills;
  const reserve = Math.max(0, -after.balance);

  return { splitDay, before, after, reserve };
}

/** Totais de gastos (fixos pagos/previstos + variáveis) dos últimos N meses, mais antigo primeiro. */
export function lastMonthsTotals(
  bills: Bill[],
  entries: BillEntry[],
  expenses: Expense[],
  endMonth: MonthKey,
  count = 12,
): { month: MonthKey; total: number }[] {
  const result: { month: MonthKey; total: number }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const month = addMonths(endMonth, -i);
    const fixed = totalFixedForMonth(bills, entries, month);
    const variable = totalVariableForMonth(expenses, month);
    result.push({ month, total: fixed + variable });
  }
  return result;
}
