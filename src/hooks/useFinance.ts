// Hooks de dados (TanStack Query) para as entidades financeiras do household.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as api from '../lib/api';
import type { BillInput, ExpenseInput, IncomeInput } from '../lib/api';
import type { BillStatus, MonthKey } from '../types/domain';
import { useAuth } from '../context/AuthContext';

export function useHousehold() {
  return useQuery({
    queryKey: ['household'],
    queryFn: api.fetchMyHousehold,
  });
}

export function useBills() {
  const { householdId } = useAuth();
  return useQuery({
    queryKey: ['bills', householdId],
    queryFn: () => api.fetchBills(householdId!),
    enabled: !!householdId,
  });
}

export function useBillEntries(billIds: string[]) {
  const sortedKey = [...billIds].sort().join(',');
  return useQuery({
    queryKey: ['billEntries', sortedKey],
    queryFn: () => api.fetchBillEntries(billIds),
    enabled: billIds.length > 0,
  });
}

export function useExpenses() {
  const { householdId } = useAuth();
  return useQuery({
    queryKey: ['expenses', householdId],
    queryFn: () => api.fetchExpenses(householdId!),
    enabled: !!householdId,
  });
}

export function useIncomes() {
  const { householdId } = useAuth();
  return useQuery({
    queryKey: ['incomes', householdId],
    queryFn: () => api.fetchIncomes(householdId!),
    enabled: !!householdId,
  });
}

/** Agrupa todos os dados financeiros do household em um só lugar. */
export function useFinanceBundle() {
  const bills = useBills();
  const expenses = useExpenses();
  const incomes = useIncomes();
  const billIds = (bills.data ?? []).map((b) => b.id);
  const billEntries = useBillEntries(billIds);

  return {
    bills: bills.data ?? [],
    expenses: expenses.data ?? [],
    incomes: incomes.data ?? [],
    billEntries: billEntries.data ?? [],
    isLoading: bills.isLoading || expenses.isLoading || incomes.isLoading || billEntries.isLoading,
    isError: bills.isError || expenses.isError || incomes.isError || billEntries.isError,
  };
}

export function usePendingInvites() {
  const { householdId } = useAuth();
  return useQuery({
    queryKey: ['invites', householdId],
    queryFn: () => api.fetchPendingInvites(householdId!),
    enabled: !!householdId,
  });
}

// ---------------------------------------------------------------------------
// Mutações
// ---------------------------------------------------------------------------

export function useBillMutations() {
  const { householdId } = useAuth();
  const qc = useQueryClient();

  const invalidate = () => qc.invalidateQueries({ queryKey: ['bills', householdId] });

  const create = useMutation({
    mutationFn: (input: BillInput) => api.createBill(householdId!, input),
    onSuccess: () => {
      invalidate();
      toast.success('Conta criada.');
    },
    onError: () => toast.error('Não foi possível criar a conta.'),
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: BillInput }) => api.updateBill(id, input),
    onSuccess: () => {
      invalidate();
      toast.success('Conta atualizada.');
    },
    onError: () => toast.error('Não foi possível atualizar a conta.'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteBill(id),
    onSuccess: () => {
      invalidate();
      toast.success('Conta excluída.');
    },
    onError: () => toast.error('Não foi possível excluir a conta.'),
  });

  return { create, update, remove };
}

export function useBillEntryMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      billId,
      month,
      changes,
      existingEntry,
      fallbackAmount,
    }: {
      billId: string;
      month: MonthKey;
      changes: { amount?: number; status?: BillStatus };
      existingEntry?: import('../types/domain').BillEntry;
      fallbackAmount?: number;
    }) => api.upsertBillEntry(billId, month, changes, existingEntry, fallbackAmount),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['billEntries'] });
    },
    onError: () => toast.error('Não foi possível salvar o lançamento.'),
  });
}

export function useExpenseMutations() {
  const { householdId } = useAuth();
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['expenses', householdId] });

  const create = useMutation({
    mutationFn: (input: ExpenseInput) => api.createExpense(householdId!, input),
    onSuccess: () => {
      invalidate();
      toast.success('Gasto lançado.');
    },
    onError: () => toast.error('Não foi possível lançar o gasto.'),
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: ExpenseInput }) =>
      api.updateExpense(id, input),
    onSuccess: () => {
      invalidate();
      toast.success('Gasto atualizado.');
    },
    onError: () => toast.error('Não foi possível atualizar o gasto.'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteExpense(id),
    onSuccess: () => {
      invalidate();
      toast.success('Gasto excluído.');
    },
    onError: () => toast.error('Não foi possível excluir o gasto.'),
  });

  return { create, update, remove };
}

export function useIncomeMutations() {
  const { householdId } = useAuth();
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['incomes', householdId] });

  const create = useMutation({
    mutationFn: (input: IncomeInput) => api.createIncome(householdId!, input),
    onSuccess: () => {
      invalidate();
      toast.success('Renda criada.');
    },
    onError: () => toast.error('Não foi possível criar a renda.'),
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: IncomeInput }) =>
      api.updateIncome(id, input),
    onSuccess: () => {
      invalidate();
      toast.success('Renda atualizada.');
    },
    onError: () => toast.error('Não foi possível atualizar a renda.'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteIncome(id),
    onSuccess: () => {
      invalidate();
      toast.success('Renda excluída.');
    },
    onError: () => toast.error('Não foi possível excluir a renda.'),
  });

  return { create, update, remove };
}

export function useInviteMutations() {
  const { householdId } = useAuth();
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['invites', householdId] });

  const create = useMutation({
    mutationFn: (email: string) => api.createInvite(householdId!, email),
    onSuccess: () => {
      invalidate();
      toast.success('Convite enviado.');
    },
    onError: () => toast.error('Não foi possível enviar o convite.'),
  });

  const cancel = useMutation({
    mutationFn: (inviteId: string) => api.cancelInvite(inviteId),
    onSuccess: () => {
      invalidate();
      toast.success('Convite cancelado.');
    },
    onError: () => toast.error('Não foi possível cancelar o convite.'),
  });

  return { create, cancel };
}
