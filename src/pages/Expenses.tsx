import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PageMonthHeader } from '../components/year-month-nav';
import { Button } from '../components/ui/button';
import { Chip } from '../components/ui/chip';
import { Skeleton } from '../components/ui/skeleton';
import { EmptyState } from '../components/ui/empty-state';
import { SheetInput, SheetSelect, SheetTable, SheetTd, SheetTh } from '../components/ui/sheet-cell';
import { useExpenseMutations, useFinanceBundle } from '../hooks/useFinance';
import { useMonth } from '../context/MonthContext';
import { dateToMonthKey, formatBRL, totalVariableForMonth } from '../lib/finance';
import { EXPENSE_CATEGORY_LABELS, OWNER_LABELS } from '../types/domain';
import type { Expense, ExpenseCategory, Owner } from '../types/domain';
import type { ExpenseInput } from '../context/DataContext';

const CATEGORY_OPTIONS = Object.entries(EXPENSE_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
const OWNER_OPTIONS = Object.entries(OWNER_LABELS).map(([value, label]) => ({ value, label }));

function expenseToInput(expense: Expense): ExpenseInput {
  const { id: _id, ...rest } = expense;
  return rest;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function Expenses() {
  const { month } = useMonth();
  const { expenses, isLoading } = useFinanceBundle();
  const { create, update, remove } = useExpenseMutations();

  const [showAll, setShowAll] = useState(false);

  const visible = useMemo(() => {
    const list = showAll ? expenses : expenses.filter((e) => dateToMonthKey(e.date) === month);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, showAll, month]);

  function patchExpense(expense: Expense, patch: Partial<ExpenseInput>) {
    update.mutate({ id: expense.id, input: { ...expenseToInput(expense), ...patch } });
  }

  function addRow() {
    create.mutate({
      date: todayIso(),
      description: 'Novo gasto',
      category: 'outros',
      amount: 0,
      paidBy: 'casal',
    });
  }

  function handleDelete(expense: Expense) {
    if (window.confirm(`Excluir o gasto "${expense.description}"?`)) {
      remove.mutate(expense.id);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {showAll ? (
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-foreground">Gastos</h1>
          <Button type="button" size="sm" onClick={addRow}>
            <Plus className="h-4 w-4" />
            Novo gasto
          </Button>
        </div>
      ) : (
        <PageMonthHeader>
          <Button type="button" size="sm" onClick={addRow}>
            <Plus className="h-4 w-4" />
            Novo gasto
          </Button>
        </PageMonthHeader>
      )}

      <div className="flex items-center justify-between">
        <Chip selected={showAll} onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Ver só o mês' : 'Ver todos os meses'}
        </Chip>
        {!showAll && (
          <span className="tabular-nums-amount text-sm font-semibold text-foreground">
            {formatBRL(totalVariableForMonth(expenses, month))}
          </span>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="Nenhum gasto por aqui"
          description="Lance os gastos do dia a dia para ver para onde o dinheiro está indo."
          action={
            <Button type="button" size="sm" onClick={addRow}>
              <Plus className="h-4 w-4" />
              Novo gasto
            </Button>
          }
        />
      ) : (
        <SheetTable>
          <thead>
            <tr>
              <SheetTh>Data</SheetTh>
              <SheetTh>Descrição</SheetTh>
              <SheetTh>Categoria</SheetTh>
              <SheetTh>Valor</SheetTh>
              <SheetTh>Pago por</SheetTh>
              <SheetTh className="text-right">Excluir</SheetTh>
            </tr>
          </thead>
          <tbody>
            {visible.map((expense) => (
              <tr key={expense.id}>
                <SheetTd>
                  <SheetInput
                    type="date"
                    className="w-36"
                    value={expense.date}
                    onChange={(e) => patchExpense(expense, { date: e.target.value })}
                  />
                </SheetTd>
                <SheetTd className="min-w-[10rem]">
                  <SheetInput
                    value={expense.description}
                    onChange={(e) => patchExpense(expense, { description: e.target.value })}
                  />
                </SheetTd>
                <SheetTd>
                  <SheetSelect
                    value={expense.category}
                    options={CATEGORY_OPTIONS}
                    onChange={(e) => patchExpense(expense, { category: e.target.value as ExpenseCategory })}
                  />
                </SheetTd>
                <SheetTd>
                  <SheetInput
                    type="number"
                    min={0}
                    step="0.01"
                    className="w-28 text-right tabular-nums-amount"
                    value={expense.amount}
                    onChange={(e) => patchExpense(expense, { amount: Number(e.target.value) || 0 })}
                  />
                </SheetTd>
                <SheetTd>
                  <SheetSelect
                    value={expense.paidBy}
                    options={OWNER_OPTIONS}
                    onChange={(e) => patchExpense(expense, { paidBy: e.target.value as Owner })}
                  />
                </SheetTd>
                <SheetTd className="text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Excluir gasto"
                    onClick={() => handleDelete(expense)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </SheetTd>
              </tr>
            ))}
          </tbody>
        </SheetTable>
      )}
    </div>
  );
}
