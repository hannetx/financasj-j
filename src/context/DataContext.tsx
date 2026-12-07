// Fonte de dados do app: tudo fica salvo no navegador (localStorage), sem
// backend. Pensado para ser simples e funcionar imediatamente após o deploy.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { seedBillEntries, seedBills, seedExpenses, seedIncomes } from '../lib/seed';
import type { Bill, BillEntry, BillStatus, Expense, Income, MonthKey } from '../types/domain';

const STORAGE_KEY = 'financas-jj:dados';
const STORAGE_VERSION = 1;

interface StoredData {
  version: number;
  bills: Bill[];
  billEntries: BillEntry[];
  expenses: Expense[];
  incomes: Income[];
}

function seedData(): StoredData {
  return {
    version: STORAGE_VERSION,
    bills: seedBills(),
    billEntries: seedBillEntries(),
    expenses: seedExpenses(),
    incomes: seedIncomes(),
  };
}

function loadInitialData(): StoredData {
  if (typeof window === 'undefined') return seedData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData();
    const parsed = JSON.parse(raw) as StoredData;
    if (!parsed || parsed.version !== STORAGE_VERSION) return seedData();
    return parsed;
  } catch {
    return seedData();
  }
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export type BillInput = Omit<Bill, 'id'>;
export type ExpenseInput = Omit<Expense, 'id'>;
export type IncomeInput = Omit<Income, 'id'>;

function billsToRows(bills: Bill[]) {
  return bills.map((b) => ({
    id: b.id,
    nome: b.name,
    categoria: b.category,
    responsavel: b.owner,
    dia: b.dueDay,
    valor_previsto: b.expectedAmount,
    ativa: b.active,
    ate: b.endMonth ?? '',
  }));
}

function billEntriesToRows(entries: BillEntry[]) {
  return entries.map((e) => ({
    id: e.id,
    conta_id: e.billId,
    mes: e.month,
    valor: e.amount,
    status: e.status,
  }));
}

function incomesToRows(incomes: Income[]) {
  return incomes.map((i) => ({
    id: i.id,
    nome: i.name,
    responsavel: i.owner,
    valor: i.amount,
    dia: i.day,
    tipo: i.kind,
    incerta_desde: i.uncertainFrom ?? '',
    ate: i.endMonth ?? '',
    beneficio: i.isBenefit,
  }));
}

function expensesToRows(expenses: Expense[]) {
  return expenses.map((e) => ({
    id: e.id,
    data: e.date,
    descricao: e.description,
    categoria: e.category,
    valor: e.amount,
    pago_por: e.paidBy,
  }));
}

type Row = Record<string, string | number | boolean | undefined>;
const asStr = (v: Row[string]) => (v === undefined || v === '' ? '' : String(v));
const asNum = (v: Row[string]) => Number(v) || 0;
const asBool = (v: Row[string]) => v === true || v === 'TRUE' || v === 'true' || v === 1;

function rowsToBills(rows: Row[]): Bill[] {
  return rows.map((row) => ({
    id: asStr(row.id) || newId(),
    name: asStr(row.nome),
    category: asStr(row.categoria) as Bill['category'],
    owner: asStr(row.responsavel) as Bill['owner'],
    dueDay: asNum(row.dia) || 1,
    expectedAmount: asNum(row.valor_previsto),
    active: asBool(row.ativa),
    endMonth: asStr(row.ate) || null,
  }));
}

function rowsToBillEntries(rows: Row[]): BillEntry[] {
  return rows.map((row) => ({
    id: asStr(row.id) || newId(),
    billId: asStr(row.conta_id),
    month: asStr(row.mes),
    amount: asNum(row.valor),
    status: (asStr(row.status) || 'pendente') as BillStatus,
  }));
}

function rowsToIncomes(rows: Row[]): Income[] {
  return rows.map((row) => ({
    id: asStr(row.id) || newId(),
    name: asStr(row.nome),
    owner: asStr(row.responsavel) as Income['owner'],
    amount: asNum(row.valor),
    day: asNum(row.dia) || 1,
    kind: asStr(row.tipo) as Income['kind'],
    uncertainFrom: asStr(row.incerta_desde) || null,
    endMonth: asStr(row.ate) || null,
    isBenefit: asBool(row.beneficio),
  }));
}

function rowsToExpenses(rows: Row[]): Expense[] {
  return rows.map((row) => ({
    id: asStr(row.id) || newId(),
    date: asStr(row.data),
    description: asStr(row.descricao),
    category: asStr(row.categoria) as Expense['category'],
    amount: asNum(row.valor),
    paidBy: asStr(row.pago_por) as Expense['paidBy'],
  }));
}

function downloadBlob(content: BlobPart, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const UNIFIED_CSV_HEADERS = [
  'tabela',
  'id',
  'nome',
  'categoria',
  'responsavel',
  'dia',
  'valor_previsto',
  'ativa',
  'ate',
  'conta_id',
  'mes',
  'status',
  'valor',
  'tipo',
  'incerta_desde',
  'beneficio',
  'data',
  'descricao',
  'pago_por',
] as const;

type UnifiedRow = Record<(typeof UNIFIED_CSV_HEADERS)[number], string | number | boolean>;

function blankUnifiedRow(tabela: string): UnifiedRow {
  const row = {} as UnifiedRow;
  for (const key of UNIFIED_CSV_HEADERS) row[key] = '';
  row.tabela = tabela;
  return row;
}

function toUnifiedRows(
  bills: Bill[],
  billEntries: BillEntry[],
  incomes: Income[],
  expenses: Expense[],
): UnifiedRow[] {
  return [
    ...billsToRows(bills).map((r) => ({ ...blankUnifiedRow('conta'), ...r })),
    ...billEntriesToRows(billEntries).map((r) => ({ ...blankUnifiedRow('lancamento'), ...r })),
    ...incomesToRows(incomes).map((r) => ({ ...blankUnifiedRow('renda'), ...r })),
    ...expensesToRows(expenses).map((r) => ({ ...blankUnifiedRow('gasto'), ...r })),
  ];
}

function fromUnifiedRows(rows: Row[]) {
  const norm = (v: Row[string]) => String(v ?? '').trim().toLowerCase();
  const contas = rows.filter((r) => norm(r.tabela) === 'conta');
  const lancamentos = rows.filter((r) => norm(r.tabela) === 'lancamento');
  const rendas = rows.filter((r) => norm(r.tabela) === 'renda');
  const gastos = rows.filter((r) => norm(r.tabela) === 'gasto');
  return {
    bills: rowsToBills(contas),
    billEntries: rowsToBillEntries(lancamentos),
    incomes: rowsToIncomes(rendas),
    expenses: rowsToExpenses(gastos),
  };
}

interface DataContextValue {
  bills: Bill[];
  billEntries: BillEntry[];
  expenses: Expense[];
  incomes: Income[];

  addBill: (input: BillInput) => void;
  updateBill: (id: string, input: BillInput) => void;
  deleteBill: (id: string) => void;

  upsertBillEntry: (
    billId: string,
    month: MonthKey,
    changes: { amount?: number; status?: BillStatus },
    fallbackAmount?: number,
  ) => void;

  addExpense: (input: ExpenseInput) => void;
  updateExpense: (id: string, input: ExpenseInput) => void;
  deleteExpense: (id: string) => void;

  addIncome: (input: IncomeInput) => void;
  updateIncome: (id: string, input: IncomeInput) => void;
  deleteIncome: (id: string) => void;

  exportExcel: () => void;
  exportCsv: () => void;
  importExcel: (file: File) => Promise<void>;
  importCsv: (file: File) => Promise<void>;
  resetToExample: () => void;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoredData>(loadInitialData);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const addBill = useCallback((input: BillInput) => {
    setData((prev) => ({ ...prev, bills: [...prev.bills, { id: newId(), ...input }] }));
  }, []);

  const updateBill = useCallback((id: string, input: BillInput) => {
    setData((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === id ? { id, ...input } : b)),
    }));
  }, []);

  const deleteBill = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== id),
      billEntries: prev.billEntries.filter((e) => e.billId !== id),
    }));
  }, []);

  const upsertBillEntry = useCallback(
    (
      billId: string,
      month: MonthKey,
      changes: { amount?: number; status?: BillStatus },
      fallbackAmount?: number,
    ) => {
      setData((prev) => {
        const existing = prev.billEntries.find((e) => e.billId === billId && e.month === month);
        if (existing) {
          return {
            ...prev,
            billEntries: prev.billEntries.map((e) =>
              e.id === existing.id
                ? { ...e, amount: changes.amount ?? e.amount, status: changes.status ?? e.status }
                : e,
            ),
          };
        }
        const entry: BillEntry = {
          id: newId(),
          billId,
          month,
          amount: changes.amount ?? fallbackAmount ?? 0,
          status: changes.status ?? 'pendente',
        };
        return { ...prev, billEntries: [...prev.billEntries, entry] };
      });
    },
    [],
  );

  const addExpense = useCallback((input: ExpenseInput) => {
    setData((prev) => ({ ...prev, expenses: [...prev.expenses, { id: newId(), ...input }] }));
  }, []);

  const updateExpense = useCallback((id: string, input: ExpenseInput) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { id, ...input } : e)),
    }));
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setData((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
  }, []);

  const addIncome = useCallback((input: IncomeInput) => {
    setData((prev) => ({ ...prev, incomes: [...prev.incomes, { id: newId(), ...input }] }));
  }, []);

  const updateIncome = useCallback((id: string, input: IncomeInput) => {
    setData((prev) => ({
      ...prev,
      incomes: prev.incomes.map((i) => (i.id === id ? { id, ...input } : i)),
    }));
  }, []);

  const deleteIncome = useCallback((id: string) => {
    setData((prev) => ({ ...prev, incomes: prev.incomes.filter((i) => i.id !== id) }));
  }, []);

  const exportExcel = useCallback(() => {
    setData((prev) => {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(billsToRows(prev.bills)), 'Contas');
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(billEntriesToRows(prev.billEntries)),
        'LancamentosContas',
      );
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(incomesToRows(prev.incomes)), 'Rendas');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expensesToRows(prev.expenses)), 'Gastos');

      const today = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `financas-jj-${today}.xlsx`);
      return prev;
    });
    toast.success('Arquivo Excel exportado.');
  }, []);

  const exportCsv = useCallback(() => {
    setData((prev) => {
      const today = new Date().toISOString().slice(0, 10);
      const rows = toUnifiedRows(prev.bills, prev.billEntries, prev.incomes, prev.expenses);
      const sheet = XLSX.utils.json_to_sheet(rows, { header: [...UNIFIED_CSV_HEADERS] });
      const csv = XLSX.utils.sheet_to_csv(sheet);
      downloadBlob(csv, `financas-jj-${today}.csv`, 'text/csv;charset=utf-8;');
      return prev;
    });
    toast.success('Arquivo CSV exportado.');
  }, []);

  const importExcel = useCallback(async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });

      const billsSheet = wb.Sheets['Contas'];
      const entriesSheet = wb.Sheets['LancamentosContas'];
      const incomesSheet = wb.Sheets['Rendas'];
      const expensesSheet = wb.Sheets['Gastos'];
      if (!billsSheet || !incomesSheet || !expensesSheet) {
        throw new Error('Planilhas esperadas (Contas, Rendas, Gastos) não encontradas.');
      }

      const bills = rowsToBills(XLSX.utils.sheet_to_json<Row>(billsSheet));
      const billEntries = entriesSheet ? rowsToBillEntries(XLSX.utils.sheet_to_json<Row>(entriesSheet)) : [];
      const incomes = rowsToIncomes(XLSX.utils.sheet_to_json<Row>(incomesSheet));
      const expenses = rowsToExpenses(XLSX.utils.sheet_to_json<Row>(expensesSheet));

      setData({ version: STORAGE_VERSION, bills, billEntries, expenses, incomes });
      toast.success('Dados importados do Excel.');
    } catch {
      toast.error('Não foi possível ler esse arquivo. Verifique se é um export do próprio app.');
    }
  }, []);

  const importCsv = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const wb = XLSX.read(text, { type: 'string', raw: true });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error('CSV vazio.');
      const rows = XLSX.utils.sheet_to_json<Row>(sheet);
      if (!rows.some((r) => r.tabela)) {
        throw new Error('Coluna "tabela" não encontrada.');
      }

      const { bills, billEntries, incomes, expenses } = fromUnifiedRows(rows);
      setData({ version: STORAGE_VERSION, bills, billEntries, incomes, expenses });
      toast.success('Dados importados do CSV.');
    } catch {
      toast.error('Não foi possível ler esse arquivo. Verifique se é um export do próprio app.');
    }
  }, []);

  const resetToExample = useCallback(() => {
    setData(seedData());
    toast.success('Dados de exemplo restaurados.');
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      bills: data.bills,
      billEntries: data.billEntries,
      expenses: data.expenses,
      incomes: data.incomes,
      addBill,
      updateBill,
      deleteBill,
      upsertBillEntry,
      addExpense,
      updateExpense,
      deleteExpense,
      addIncome,
      updateIncome,
      deleteIncome,
      exportExcel,
      exportCsv,
      importExcel,
      importCsv,
      resetToExample,
    }),
    [
      data,
      addBill,
      updateBill,
      deleteBill,
      upsertBillEntry,
      addExpense,
      updateExpense,
      deleteExpense,
      addIncome,
      updateIncome,
      deleteIncome,
      exportExcel,
      exportCsv,
      importExcel,
      importCsv,
      resetToExample,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve ser usado dentro de <DataProvider>.');
  return ctx;
}
