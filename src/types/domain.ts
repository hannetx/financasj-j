// Tipos de domínio do app. Datas de mês usam o formato 'YYYY-MM'.

export type Owner = 'jo' | 'joao' | 'casal';

/**
 * Categoria (ou subcategoria, quando `parentId` aponta para outra categoria).
 * Usada tanto por Contas quanto por Gastos — o mesmo conjunto para os dois.
 */
export interface Category {
  id: string;
  name: string;
  parentId: string | null;
}

export type IncomeKind = 'fixa' | 'incerta' | 'temporaria';

export type BillStatus = 'pendente' | 'pago';

/** Mês no formato 'YYYY-MM', sempre representando o 1º dia do mês. */
export type MonthKey = string;

export interface Bill {
  id: string;
  name: string;
  category: string; // id de Category
  owner: Owner;
  dueDay: number; // 1-31
  expectedAmount: number;
  active: boolean;
  endMonth?: MonthKey | null;
  /**
   * Se o valor do último lançamento deve se repetir automaticamente nos meses
   * seguintes sem lançamento próprio (ex.: aluguel, que não muda). Quando `false`,
   * um mês futuro sem lançamento explícito não herda o valor de um mês anterior
   * (fica "sem valor definido" até alguém preencher) — pensado pra compras/contas
   * irregulares que não dá pra supor que vão se repetir (ex.: compras no cartão).
   * Ausente ou `true` = repete (comportamento padrão).
   */
  carryForward?: boolean;
}

/** Um item dentro da fatura/lançamento de uma conta num mês (ex.: itens do cartão). */
export interface BillEntryItem {
  id: string;
  description: string;
  amount: number;
  category: string; // id de Category
}

export interface BillEntry {
  id: string;
  billId: string;
  month: MonthKey;
  amount: number;
  status: BillStatus;
  /** Anotação livre sobre o lançamento do mês (ex.: observações da fatura). */
  note?: string | null;
  /** Itens detalhados da fatura/lançamento; quando presentes, `amount` é a soma deles. */
  items?: BillEntryItem[] | null;
}

export interface Expense {
  id: string;
  date: string; // 'YYYY-MM-DD'
  description: string;
  category: string; // id de Category
  amount: number;
  paidBy: Owner;
}

export interface Income {
  id: string;
  name: string;
  owner: Owner;
  amount: number;
  day: number; // 1-31
  kind: IncomeKind;
  uncertainFrom?: MonthKey | null;
  endMonth?: MonthKey | null;
  isBenefit: boolean;
}

/** Valor de uma renda num mês específico (ex.: renda variável tipo cashback de cartão). */
export interface IncomeEntry {
  id: string;
  incomeId: string;
  month: MonthKey;
  amount: number;
}

export const OWNER_LABELS: Record<Owner, string> = {
  jo: 'Jô',
  joao: 'João',
  casal: 'Casal',
};

export const INCOME_KIND_LABELS: Record<IncomeKind, string> = {
  fixa: 'Fixa',
  incerta: 'Incerta',
  temporaria: 'Temporária',
};
