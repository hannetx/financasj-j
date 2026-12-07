// Tipos de domínio do app. Datas de mês usam o formato 'YYYY-MM'.

export type Owner = 'jo' | 'joao' | 'casal';

export type BillCategory =
  | 'moradia'
  | 'cartoes'
  | 'emprestimos'
  | 'educacao'
  | 'telefonia_internet'
  | 'outros';

export type ExpenseCategory =
  | 'mercado'
  | 'acougue'
  | 'ifood'
  | 'lazer'
  | 'transporte'
  | 'saude'
  | 'outros';

export type IncomeKind = 'fixa' | 'incerta' | 'temporaria';

export type BillStatus = 'pendente' | 'pago';

/** Mês no formato 'YYYY-MM', sempre representando o 1º dia do mês. */
export type MonthKey = string;

export interface Bill {
  id: string;
  householdId: string;
  name: string;
  category: BillCategory;
  owner: Owner;
  dueDay: number; // 1-31
  expectedAmount: number;
  active: boolean;
  endMonth?: MonthKey | null;
}

export interface BillEntry {
  id: string;
  billId: string;
  month: MonthKey;
  amount: number;
  status: BillStatus;
}

export interface Expense {
  id: string;
  householdId: string;
  date: string; // 'YYYY-MM-DD'
  description: string;
  category: ExpenseCategory;
  amount: number;
  paidBy: Owner;
}

export interface Income {
  id: string;
  householdId: string;
  name: string;
  owner: Owner;
  amount: number;
  day: number; // 1-31
  kind: IncomeKind;
  uncertainFrom?: MonthKey | null;
  endMonth?: MonthKey | null;
  isBenefit: boolean;
}

export const BILL_CATEGORY_LABELS: Record<BillCategory, string> = {
  moradia: 'Moradia',
  cartoes: 'Cartões',
  emprestimos: 'Empréstimos',
  educacao: 'Educação',
  telefonia_internet: 'Telefonia/Internet',
  outros: 'Outros',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  mercado: 'Mercado',
  acougue: 'Açougue',
  ifood: 'iFood',
  lazer: 'Lazer',
  transporte: 'Transporte',
  saude: 'Saúde',
  outros: 'Outros',
};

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
