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
import { seedBillEntries, seedBills, seedCategories, seedExpenses, seedIncomes } from '../lib/seed';
import type {
  Bill,
  BillEntry,
  BillEntryItem,
  BillStatus,
  Category,
  Expense,
  Income,
  IncomeEntry,
  MonthKey,
} from '../types/domain';

const STORAGE_KEY = 'financas-jj:dados';
const STORAGE_VERSION = 1;

const DEFAULT_SPLIT_DAY = 20;

interface StoredData {
  version: number;
  bills: Bill[];
  billEntries: BillEntry[];
  expenses: Expense[];
  incomes: Income[];
  incomeEntries: IncomeEntry[];
  categories: Category[];
  splitDay: number;
}

function seedData(): StoredData {
  return {
    version: STORAGE_VERSION,
    bills: seedBills(),
    billEntries: seedBillEntries(),
    expenses: seedExpenses(),
    incomes: seedIncomes(),
    incomeEntries: [],
    categories: seedCategories(),
    splitDay: DEFAULT_SPLIT_DAY,
  };
}

/**
 * Preenche no que já está salvo apenas o que falta em relação aos dados de
 * exemplo atuais (contas e lançamentos por mês novos desde a última vez que a
 * pessoa abriu o app) — sem nunca sobrescrever ou apagar o que ela já tem
 * salvo. Assim uma correção nos dados de exemplo (ex.: valores novos vindos da
 * planilha) chega em quem já usa o app, sem resetar edições feitas por ela.
 */
function mergeMissingSeedData(parsed: StoredData): StoredData {
  const seedBillList = seedBills();
  const seedEntryList = seedBillEntries();

  const existingBillIds = new Set(parsed.bills.map((b) => b.id));
  const newBills = seedBillList.filter((b) => !existingBillIds.has(b.id));

  const billIdsAfterMerge = new Set([...existingBillIds, ...newBills.map((b) => b.id)]);
  const existingEntryKeys = new Set(parsed.billEntries.map((e) => `${e.billId}:${e.month}`));
  const newEntries = seedEntryList.filter(
    (e) => billIdsAfterMerge.has(e.billId) && !existingEntryKeys.has(`${e.billId}:${e.month}`),
  );

  if (newBills.length === 0 && newEntries.length === 0) return parsed;

  return {
    ...parsed,
    bills: [...parsed.bills, ...newBills],
    billEntries: [...parsed.billEntries, ...newEntries],
  };
}

function loadInitialData(): StoredData {
  if (typeof window === 'undefined') return seedData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData();
    const parsed = JSON.parse(raw) as StoredData;
    if (!parsed || parsed.version !== STORAGE_VERSION) return seedData();
    if (!parsed.categories || parsed.categories.length === 0) {
      parsed.categories = seedCategories();
    }
    if (!Array.isArray(parsed.incomeEntries)) {
      parsed.incomeEntries = [];
    }
    if (!parsed.splitDay || parsed.splitDay < 1 || parsed.splitDay > 28) {
      parsed.splitDay = DEFAULT_SPLIT_DAY;
    }
    return mergeMissingSeedData(parsed);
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
export type CategoryInput = Omit<Category, 'id'>;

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
    continua: b.carryForward !== false,
  }));
}

function billEntriesToRows(entries: BillEntry[]) {
  return entries.map((e) => ({
    id: e.id,
    conta_id: e.billId,
    mes: e.month,
    valor: e.amount,
    status: e.status,
    nota: e.note ?? '',
    itens: e.items && e.items.length > 0 ? JSON.stringify(e.items) : '',
  }));
}

function categoriesToRows(categories: Category[]) {
  return categories.map((c) => ({
    id: c.id,
    nome: c.name,
    categoria_pai: c.parentId ?? '',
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

function incomeEntriesToRows(entries: IncomeEntry[]) {
  return entries.map((e) => ({
    id: e.id,
    renda_id: e.incomeId,
    mes: e.month,
    valor: e.amount,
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
    carryForward: row.continua === undefined || row.continua === '' ? true : asBool(row.continua),
  }));
}

function parseBillEntryItems(raw: Row[string]): BillEntryItem[] | null {
  const text = asStr(raw);
  if (!text) return null;
  try {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((item) => ({
      id: asStr(item?.id) || newId(),
      description: asStr(item?.description),
      amount: asNum(item?.amount),
      category: asStr(item?.category),
    }));
  } catch {
    return null;
  }
}

function rowsToBillEntries(rows: Row[]): BillEntry[] {
  return rows.map((row) => ({
    id: asStr(row.id) || newId(),
    billId: asStr(row.conta_id),
    month: asStr(row.mes),
    amount: asNum(row.valor),
    status: (asStr(row.status) || 'pendente') as BillStatus,
    note: asStr(row.nota) || null,
    items: parseBillEntryItems(row.itens),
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

function rowsToIncomeEntries(rows: Row[]): IncomeEntry[] {
  return rows.map((row) => ({
    id: asStr(row.id) || newId(),
    incomeId: asStr(row.renda_id),
    month: asStr(row.mes),
    amount: asNum(row.valor),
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

function rowsToCategories(rows: Row[]): Category[] {
  return rows.map((row) => ({
    id: asStr(row.id) || newId(),
    name: asStr(row.nome),
    parentId: asStr(row.categoria_pai) || null,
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
  'categoria_pai',
  'responsavel',
  'dia',
  'valor_previsto',
  'ativa',
  'continua',
  'ate',
  'conta_id',
  'renda_id',
  'mes',
  'status',
  'nota',
  'itens',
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
  incomeEntries: IncomeEntry[],
  expenses: Expense[],
  categories: Category[],
): UnifiedRow[] {
  return [
    ...categoriesToRows(categories).map((r) => ({ ...blankUnifiedRow('categoria'), ...r })),
    ...billsToRows(bills).map((r) => ({ ...blankUnifiedRow('conta'), ...r })),
    ...billEntriesToRows(billEntries).map((r) => ({ ...blankUnifiedRow('lancamento'), ...r })),
    ...incomesToRows(incomes).map((r) => ({ ...blankUnifiedRow('renda'), ...r })),
    ...incomeEntriesToRows(incomeEntries).map((r) => ({ ...blankUnifiedRow('renda_lancamento'), ...r })),
    ...expensesToRows(expenses).map((r) => ({ ...blankUnifiedRow('gasto'), ...r })),
  ];
}

function fromUnifiedRows(rows: Row[]) {
  const norm = (v: Row[string]) => String(v ?? '').trim().toLowerCase();
  const categorias = rows.filter((r) => norm(r.tabela) === 'categoria');
  const contas = rows.filter((r) => norm(r.tabela) === 'conta');
  const lancamentos = rows.filter((r) => norm(r.tabela) === 'lancamento');
  const rendas = rows.filter((r) => norm(r.tabela) === 'renda');
  const rendaLancamentos = rows.filter((r) => norm(r.tabela) === 'renda_lancamento');
  const gastos = rows.filter((r) => norm(r.tabela) === 'gasto');
  return {
    categories: categorias.length > 0 ? rowsToCategories(categorias) : seedCategories(),
    bills: rowsToBills(contas),
    billEntries: rowsToBillEntries(lancamentos),
    incomes: rowsToIncomes(rendas),
    incomeEntries: rowsToIncomeEntries(rendaLancamentos),
    expenses: rowsToExpenses(gastos),
  };
}

export interface BillEntryChanges {
  amount?: number;
  status?: BillStatus;
  note?: string | null;
  items?: BillEntryItem[] | null;
}

export interface IncomeEntryChanges {
  amount?: number;
}

interface DataContextValue {
  bills: Bill[];
  billEntries: BillEntry[];
  expenses: Expense[];
  incomes: Income[];
  incomeEntries: IncomeEntry[];
  categories: Category[];
  splitDay: number;

  addBill: (input: BillInput) => void;
  updateBill: (id: string, input: BillInput) => void;
  deleteBill: (id: string) => void;

  upsertBillEntry: (
    billId: string,
    month: MonthKey,
    changes: BillEntryChanges,
    fallbackAmount?: number,
  ) => void;

  addExpense: (input: ExpenseInput) => void;
  updateExpense: (id: string, input: ExpenseInput) => void;
  deleteExpense: (id: string) => void;

  addIncome: (input: IncomeInput) => void;
  updateIncome: (id: string, input: IncomeInput) => void;
  deleteIncome: (id: string) => void;

  upsertIncomeEntry: (
    incomeId: string,
    month: MonthKey,
    changes: IncomeEntryChanges,
    fallbackAmount?: number,
  ) => void;

  addCategory: (input: CategoryInput) => void;
  updateCategory: (id: string, input: CategoryInput) => void;
  deleteCategory: (id: string) => void;

  exportExcel: () => void;
  exportCsv: () => void;
  importExcel: (file: File) => Promise<void>;
  importCsv: (file: File) => Promise<void>;
  resetToExample: () => void;
  setSplitDay: (day: number) => void;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoredData>(loadInitialData);

  // Pede pro navegador não apagar os dados do app sob pressão de espaço (ex.: pouco
  // armazenamento no celular). Sem efeito em navegadores que não suportam a API.
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Falha ao salvar no armazenamento do navegador', err);
      toast.error(
        'Não deu pra salvar essa alteração neste navegador (modo anônimo/privado ou armazenamento bloqueado costumam ser a causa). Ela some se você recarregar a página.',
        { duration: 8000 },
      );
    }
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
    (billId: string, month: MonthKey, changes: BillEntryChanges, fallbackAmount?: number) => {
      setData((prev) => {
        const existing = prev.billEntries.find((e) => e.billId === billId && e.month === month);
        const items = changes.items !== undefined ? changes.items : (existing?.items ?? null);
        const hasItems = !!items && items.length > 0;
        const amount = hasItems
          ? items!.reduce((sum, item) => sum + item.amount, 0)
          : (changes.amount ?? existing?.amount ?? fallbackAmount ?? 0);
        const note = changes.note !== undefined ? changes.note : (existing?.note ?? null);
        const status = changes.status ?? existing?.status ?? 'pendente';

        if (existing) {
          return {
            ...prev,
            billEntries: prev.billEntries.map((e) =>
              e.id === existing.id ? { ...e, amount, status, note, items } : e,
            ),
          };
        }
        const entry: BillEntry = { id: newId(), billId, month, amount, status, note, items };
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
    setData((prev) => ({
      ...prev,
      incomes: prev.incomes.filter((i) => i.id !== id),
      incomeEntries: prev.incomeEntries.filter((e) => e.incomeId !== id),
    }));
  }, []);

  const upsertIncomeEntry = useCallback(
    (incomeId: string, month: MonthKey, changes: IncomeEntryChanges, fallbackAmount?: number) => {
      setData((prev) => {
        const existing = prev.incomeEntries.find((e) => e.incomeId === incomeId && e.month === month);
        const amount = changes.amount ?? existing?.amount ?? fallbackAmount ?? 0;

        if (existing) {
          return {
            ...prev,
            incomeEntries: prev.incomeEntries.map((e) => (e.id === existing.id ? { ...e, amount } : e)),
          };
        }
        const entry: IncomeEntry = { id: newId(), incomeId, month, amount };
        return { ...prev, incomeEntries: [...prev.incomeEntries, entry] };
      });
    },
    [],
  );

  const addCategory = useCallback((input: CategoryInput) => {
    setData((prev) => ({ ...prev, categories: [...prev.categories, { id: newId(), ...input }] }));
  }, []);

  const updateCategory = useCallback((id: string, input: CategoryInput) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { id, ...input } : c)),
    }));
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setData((prev) => {
      const inUseByBill = prev.bills.some((b) => b.category === id);
      const inUseByExpense = prev.expenses.some((e) => e.category === id);
      const inUseByItem = prev.billEntries.some((entry) =>
        (entry.items ?? []).some((item) => item.category === id),
      );
      const hasSubcategory = prev.categories.some((c) => c.parentId === id);
      if (inUseByBill || inUseByExpense || inUseByItem || hasSubcategory) {
        toast.error(
          'Essa categoria está em uso (em contas, gastos, itens de fatura ou subcategorias). Troque antes de excluir.',
        );
        return prev;
      }
      return { ...prev, categories: prev.categories.filter((c) => c.id !== id) };
    });
  }, []);

  const exportExcel = useCallback(() => {
    setData((prev) => {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(categoriesToRows(prev.categories)),
        'Categorias',
      );
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(billsToRows(prev.bills)), 'Contas');
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(billEntriesToRows(prev.billEntries)),
        'LancamentosContas',
      );
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(incomesToRows(prev.incomes)), 'Rendas');
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(incomeEntriesToRows(prev.incomeEntries)),
        'LancamentosRendas',
      );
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
      const rows = toUnifiedRows(
        prev.bills,
        prev.billEntries,
        prev.incomes,
        prev.incomeEntries,
        prev.expenses,
        prev.categories,
      );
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

      const categoriesSheet = wb.Sheets['Categorias'];
      const billsSheet = wb.Sheets['Contas'];
      const entriesSheet = wb.Sheets['LancamentosContas'];
      const incomesSheet = wb.Sheets['Rendas'];
      const incomeEntriesSheet = wb.Sheets['LancamentosRendas'];
      const expensesSheet = wb.Sheets['Gastos'];
      if (!billsSheet || !incomesSheet || !expensesSheet) {
        throw new Error('Planilhas esperadas (Contas, Rendas, Gastos) não encontradas.');
      }

      const categories = categoriesSheet
        ? rowsToCategories(XLSX.utils.sheet_to_json<Row>(categoriesSheet))
        : seedCategories();
      const bills = rowsToBills(XLSX.utils.sheet_to_json<Row>(billsSheet));
      const billEntries = entriesSheet ? rowsToBillEntries(XLSX.utils.sheet_to_json<Row>(entriesSheet)) : [];
      const incomes = rowsToIncomes(XLSX.utils.sheet_to_json<Row>(incomesSheet));
      const incomeEntries = incomeEntriesSheet
        ? rowsToIncomeEntries(XLSX.utils.sheet_to_json<Row>(incomeEntriesSheet))
        : [];
      const expenses = rowsToExpenses(XLSX.utils.sheet_to_json<Row>(expensesSheet));

      setData((prev) => ({
        version: STORAGE_VERSION,
        bills,
        billEntries,
        expenses,
        incomes,
        incomeEntries,
        categories,
        splitDay: prev.splitDay,
      }));
      toast.success('Dados importados do Excel.');
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'formato não reconhecido';
      toast.error(`Não foi possível ler esse arquivo (${reason}). Verifique se é um export do próprio app.`);
    }
  }, []);

  const importCsv = useCallback(async (file: File) => {
    try {
      const rawText = await file.text();
      // Excel sempre grava um BOM (marca de ordem de bytes) no início do CSV, para
      // acentos ficarem certos ao reabrir nele; sem remover, o cabeçalho "tabela" não é
      // reconhecido.
      const text = rawText.replace(/^\uFEFF/, '');
      const wb = XLSX.read(text, { type: 'string', raw: true });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error('CSV vazio.');
      const rows = XLSX.utils.sheet_to_json<Row>(sheet);
      if (!rows.some((r) => r.tabela)) {
        throw new Error('Coluna "tabela" não encontrada.');
      }

      const { bills, billEntries, incomes, incomeEntries, expenses, categories } = fromUnifiedRows(rows);
      setData((prev) => ({
        version: STORAGE_VERSION,
        bills,
        billEntries,
        incomes,
        incomeEntries,
        expenses,
        categories,
        splitDay: prev.splitDay,
      }));
      toast.success('Dados importados do CSV.');
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'formato não reconhecido';
      toast.error(`Não foi possível ler esse arquivo (${reason}). Verifique se é um export do próprio app.`);
    }
  }, []);

  const resetToExample = useCallback(() => {
    setData(seedData());
    toast.success('Dados de exemplo restaurados.');
  }, []);

  const setSplitDay = useCallback((day: number) => {
    const clamped = Math.min(28, Math.max(1, Math.round(day) || DEFAULT_SPLIT_DAY));
    setData((prev) => ({ ...prev, splitDay: clamped }));
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      bills: data.bills,
      billEntries: data.billEntries,
      expenses: data.expenses,
      incomes: data.incomes,
      incomeEntries: data.incomeEntries,
      categories: data.categories,
      splitDay: data.splitDay,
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
      upsertIncomeEntry,
      addCategory,
      updateCategory,
      deleteCategory,
      exportExcel,
      exportCsv,
      importExcel,
      importCsv,
      resetToExample,
      setSplitDay,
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
      upsertIncomeEntry,
      addCategory,
      updateCategory,
      deleteCategory,
      exportExcel,
      exportCsv,
      importExcel,
      importCsv,
      resetToExample,
      setSplitDay,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve ser usado dentro de <DataProvider>.');
  return ctx;
}
