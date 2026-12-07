// Camada de acesso a dados: conversão entre linhas do Supabase (snake_case)
// e os tipos de domínio do app (camelCase), e as operações de CRUD.

import { supabase } from './supabase';
import type {
  Bill,
  BillCategory,
  BillEntry,
  BillStatus,
  Expense,
  ExpenseCategory,
  Income,
  IncomeKind,
  MonthKey,
  Owner,
} from '../types/domain';

function monthKeyToDate(month: MonthKey): string {
  return `${month}-01`;
}

function dateToMonthKeyStr(date: string | null): MonthKey | null {
  return date ? date.slice(0, 7) : null;
}

// ---------------------------------------------------------------------------
// Household
// ---------------------------------------------------------------------------

export interface HouseholdMembership {
  householdId: string;
  householdName: string;
  userId: string;
  displayName: string | null;
}

export async function fetchMyHousehold(): Promise<HouseholdMembership | null> {
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from('household_members')
    .select('household_id, user_id, display_name, households ( name )')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const householdRow = data.households as unknown as { name: string } | null;

  return {
    householdId: data.household_id,
    householdName: householdRow?.name ?? 'Nosso lar',
    userId: data.user_id,
    displayName: data.display_name,
  };
}

export async function fetchHouseholdMembers(householdId: string) {
  const { data, error } = await supabase
    .from('household_members')
    .select('id, user_id, display_name, created_at')
    .eq('household_id', householdId);
  if (error) throw error;
  return data;
}

export async function fetchPendingInvites(householdId: string) {
  const { data, error } = await supabase
    .from('household_invites')
    .select('id, email, created_at, accepted_at')
    .eq('household_id', householdId)
    .is('accepted_at', null);
  if (error) throw error;
  return data;
}

export async function createInvite(householdId: string, email: string) {
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase.from('household_invites').insert({
    household_id: householdId,
    email: email.trim().toLowerCase(),
    invited_by: userData.user?.id,
  });
  if (error) throw error;
}

export async function cancelInvite(inviteId: string) {
  const { error } = await supabase.from('household_invites').delete().eq('id', inviteId);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Bills
// ---------------------------------------------------------------------------

interface BillRow {
  id: string;
  household_id: string;
  name: string;
  category: BillCategory;
  owner: Owner;
  due_day: number;
  expected_amount: number;
  active: boolean;
  end_month: string | null;
}

function mapBillRow(row: BillRow): Bill {
  return {
    id: row.id,
    householdId: row.household_id,
    name: row.name,
    category: row.category,
    owner: row.owner,
    dueDay: row.due_day,
    expectedAmount: Number(row.expected_amount),
    active: row.active,
    endMonth: dateToMonthKeyStr(row.end_month),
  };
}

export async function fetchBills(householdId: string): Promise<Bill[]> {
  const { data, error } = await supabase
    .from('bills')
    .select('*')
    .eq('household_id', householdId)
    .order('due_day', { ascending: true });
  if (error) throw error;
  return (data as BillRow[]).map(mapBillRow);
}

export interface BillInput {
  name: string;
  category: BillCategory;
  owner: Owner;
  dueDay: number;
  expectedAmount: number;
  active: boolean;
  endMonth?: MonthKey | null;
}

export async function createBill(householdId: string, input: BillInput): Promise<void> {
  const { error } = await supabase.from('bills').insert({
    household_id: householdId,
    name: input.name,
    category: input.category,
    owner: input.owner,
    due_day: input.dueDay,
    expected_amount: input.expectedAmount,
    active: input.active,
    end_month: input.endMonth ? monthKeyToDate(input.endMonth) : null,
  });
  if (error) throw error;
}

export async function updateBill(billId: string, input: BillInput): Promise<void> {
  const { error } = await supabase
    .from('bills')
    .update({
      name: input.name,
      category: input.category,
      owner: input.owner,
      due_day: input.dueDay,
      expected_amount: input.expectedAmount,
      active: input.active,
      end_month: input.endMonth ? monthKeyToDate(input.endMonth) : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', billId);
  if (error) throw error;
}

export async function deleteBill(billId: string): Promise<void> {
  const { error } = await supabase.from('bills').delete().eq('id', billId);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Bill entries
// ---------------------------------------------------------------------------

interface BillEntryRow {
  id: string;
  bill_id: string;
  month: string;
  amount: number;
  status: BillStatus;
}

function mapBillEntryRow(row: BillEntryRow): BillEntry {
  return {
    id: row.id,
    billId: row.bill_id,
    month: dateToMonthKeyStr(row.month) as MonthKey,
    amount: Number(row.amount),
    status: row.status,
  };
}

export async function fetchBillEntries(billIds: string[]): Promise<BillEntry[]> {
  if (billIds.length === 0) return [];
  const { data, error } = await supabase
    .from('bill_entries')
    .select('*')
    .in('bill_id', billIds);
  if (error) throw error;
  return (data as BillEntryRow[]).map(mapBillEntryRow);
}

/** Cria ou atualiza o lançamento de uma conta num mês (valor real e/ou status). */
export async function upsertBillEntry(
  billId: string,
  month: MonthKey,
  changes: { amount?: number; status?: BillStatus },
  existingEntry?: BillEntry,
  fallbackAmount?: number,
): Promise<void> {
  const amount = changes.amount ?? existingEntry?.amount ?? fallbackAmount ?? 0;
  const status = changes.status ?? existingEntry?.status ?? 'pendente';

  if (existingEntry) {
    const { error } = await supabase
      .from('bill_entries')
      .update({ amount, status, updated_at: new Date().toISOString() })
      .eq('id', existingEntry.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('bill_entries').insert({
      bill_id: billId,
      month: monthKeyToDate(month),
      amount,
      status,
    });
    if (error) throw error;
  }
}

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

interface ExpenseRow {
  id: string;
  household_id: string;
  date: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  paid_by: Owner;
}

function mapExpenseRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    householdId: row.household_id,
    date: row.date,
    description: row.description,
    category: row.category,
    amount: Number(row.amount),
    paidBy: row.paid_by,
  };
}

export async function fetchExpenses(householdId: string): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('household_id', householdId)
    .order('date', { ascending: false });
  if (error) throw error;
  return (data as ExpenseRow[]).map(mapExpenseRow);
}

export interface ExpenseInput {
  date: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  paidBy: Owner;
}

export async function createExpense(householdId: string, input: ExpenseInput): Promise<void> {
  const { error } = await supabase.from('expenses').insert({
    household_id: householdId,
    date: input.date,
    description: input.description,
    category: input.category,
    amount: input.amount,
    paid_by: input.paidBy,
  });
  if (error) throw error;
}

export async function updateExpense(expenseId: string, input: ExpenseInput): Promise<void> {
  const { error } = await supabase
    .from('expenses')
    .update({
      date: input.date,
      description: input.description,
      category: input.category,
      amount: input.amount,
      paid_by: input.paidBy,
      updated_at: new Date().toISOString(),
    })
    .eq('id', expenseId);
  if (error) throw error;
}

export async function deleteExpense(expenseId: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Incomes
// ---------------------------------------------------------------------------

interface IncomeRow {
  id: string;
  household_id: string;
  name: string;
  owner: Owner;
  amount: number;
  day: number;
  kind: IncomeKind;
  uncertain_from: string | null;
  end_month: string | null;
  is_benefit: boolean;
}

function mapIncomeRow(row: IncomeRow): Income {
  return {
    id: row.id,
    householdId: row.household_id,
    name: row.name,
    owner: row.owner,
    amount: Number(row.amount),
    day: row.day,
    kind: row.kind,
    uncertainFrom: dateToMonthKeyStr(row.uncertain_from),
    endMonth: dateToMonthKeyStr(row.end_month),
    isBenefit: row.is_benefit,
  };
}

export async function fetchIncomes(householdId: string): Promise<Income[]> {
  const { data, error } = await supabase
    .from('incomes')
    .select('*')
    .eq('household_id', householdId)
    .order('day', { ascending: true });
  if (error) throw error;
  return (data as IncomeRow[]).map(mapIncomeRow);
}

export interface IncomeInput {
  name: string;
  owner: Owner;
  amount: number;
  day: number;
  kind: IncomeKind;
  uncertainFrom?: MonthKey | null;
  endMonth?: MonthKey | null;
  isBenefit: boolean;
}

export async function createIncome(householdId: string, input: IncomeInput): Promise<void> {
  const { error } = await supabase.from('incomes').insert({
    household_id: householdId,
    name: input.name,
    owner: input.owner,
    amount: input.amount,
    day: input.day,
    kind: input.kind,
    uncertain_from: input.uncertainFrom ? monthKeyToDate(input.uncertainFrom) : null,
    end_month: input.endMonth ? monthKeyToDate(input.endMonth) : null,
    is_benefit: input.isBenefit,
  });
  if (error) throw error;
}

export async function updateIncome(incomeId: string, input: IncomeInput): Promise<void> {
  const { error } = await supabase
    .from('incomes')
    .update({
      name: input.name,
      owner: input.owner,
      amount: input.amount,
      day: input.day,
      kind: input.kind,
      uncertain_from: input.uncertainFrom ? monthKeyToDate(input.uncertainFrom) : null,
      end_month: input.endMonth ? monthKeyToDate(input.endMonth) : null,
      is_benefit: input.isBenefit,
      updated_at: new Date().toISOString(),
    })
    .eq('id', incomeId);
  if (error) throw error;
}

export async function deleteIncome(incomeId: string): Promise<void> {
  const { error } = await supabase.from('incomes').delete().eq('id', incomeId);
  if (error) throw error;
}
