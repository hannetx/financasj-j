// Camada fina sobre o DataContext, no formato que as telas já esperam
// (bundle de dados + mutações com `.mutate(input, { onSuccess })`).

import { useData } from '../context/DataContext';
import type {
  BillEntryChanges,
  BillInput,
  CategoryInput,
  ExpenseInput,
  IncomeEntryChanges,
  IncomeInput,
} from '../context/DataContext';
import type { MonthKey } from '../types/domain';

interface MutationOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

function runMutation<T>(fn: (value: T) => void, value: T, options?: MutationOptions) {
  try {
    fn(value);
    options?.onSuccess?.();
  } catch (error) {
    options?.onError?.(error);
  }
}

export function useFinanceBundle() {
  const { bills, billEntries, expenses, incomes, incomeEntries, categories, splitDay } = useData();
  return {
    bills,
    billEntries,
    expenses,
    incomes,
    incomeEntries,
    categories,
    splitDay,
    isLoading: false,
    isError: false,
  };
}

export function useBillMutations() {
  const { addBill, updateBill, deleteBill } = useData();

  return {
    create: {
      mutate: (input: BillInput, options?: MutationOptions) => runMutation(addBill, input, options),
      isPending: false,
    },
    update: {
      mutate: (
        { id, input }: { id: string; input: BillInput },
        options?: MutationOptions,
      ) => runMutation(() => updateBill(id, input), undefined, options),
      isPending: false,
    },
    remove: {
      mutate: (id: string, options?: MutationOptions) => runMutation(deleteBill, id, options),
      isPending: false,
    },
  };
}

export function useBillEntryMutation() {
  const { upsertBillEntry } = useData();

  return {
    mutate: (
      input: {
        billId: string;
        month: MonthKey;
        changes: BillEntryChanges;
        fallbackAmount?: number;
      },
      options?: MutationOptions,
    ) =>
      runMutation(
        () => upsertBillEntry(input.billId, input.month, input.changes, input.fallbackAmount),
        undefined,
        options,
      ),
    isPending: false,
  };
}

export function useIncomeEntryMutation() {
  const { upsertIncomeEntry } = useData();

  return {
    mutate: (
      input: {
        incomeId: string;
        month: MonthKey;
        changes: IncomeEntryChanges;
        fallbackAmount?: number;
      },
      options?: MutationOptions,
    ) =>
      runMutation(
        () => upsertIncomeEntry(input.incomeId, input.month, input.changes, input.fallbackAmount),
        undefined,
        options,
      ),
    isPending: false,
  };
}

export function useExpenseMutations() {
  const { addExpense, updateExpense, deleteExpense } = useData();

  return {
    create: {
      mutate: (input: ExpenseInput, options?: MutationOptions) =>
        runMutation(addExpense, input, options),
      isPending: false,
    },
    update: {
      mutate: (
        { id, input }: { id: string; input: ExpenseInput },
        options?: MutationOptions,
      ) => runMutation(() => updateExpense(id, input), undefined, options),
      isPending: false,
    },
    remove: {
      mutate: (id: string, options?: MutationOptions) => runMutation(deleteExpense, id, options),
      isPending: false,
    },
  };
}

export function useIncomeMutations() {
  const { addIncome, updateIncome, deleteIncome } = useData();

  return {
    create: {
      mutate: (input: IncomeInput, options?: MutationOptions) =>
        runMutation(addIncome, input, options),
      isPending: false,
    },
    update: {
      mutate: (
        { id, input }: { id: string; input: IncomeInput },
        options?: MutationOptions,
      ) => runMutation(() => updateIncome(id, input), undefined, options),
      isPending: false,
    },
    remove: {
      mutate: (id: string, options?: MutationOptions) => runMutation(deleteIncome, id, options),
      isPending: false,
    },
  };
}

export function useCategoryMutations() {
  const { addCategory, updateCategory, deleteCategory } = useData();

  return {
    create: {
      mutate: (input: CategoryInput, options?: MutationOptions) =>
        runMutation(addCategory, input, options),
      isPending: false,
    },
    update: {
      mutate: (
        { id, input }: { id: string; input: CategoryInput },
        options?: MutationOptions,
      ) => runMutation(() => updateCategory(id, input), undefined, options),
      isPending: false,
    },
    remove: {
      mutate: (id: string, options?: MutationOptions) => runMutation(deleteCategory, id, options),
      isPending: false,
    },
  };
}
