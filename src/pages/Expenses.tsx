import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { MonthSwitcher } from '../components/month-switcher';
import { Button } from '../components/ui/button';
import { Chip } from '../components/ui/chip';
import { Skeleton } from '../components/ui/skeleton';
import { EmptyState } from '../components/ui/empty-state';
import { ExpenseFormDialog } from '../components/expense-form-dialog';
import { useExpenseMutations, useFinanceBundle } from '../hooks/useFinance';
import { useMonth } from '../context/MonthContext';
import { dateToMonthKey, formatBRL, totalVariableForMonth } from '../lib/finance';
import { EXPENSE_CATEGORY_LABELS, OWNER_LABELS } from '../types/domain';
import type { Expense } from '../types/domain';
import type { ExpenseInput } from '../lib/api';

export function Expenses() {
  const { month, setMonth } = useMonth();
  const { expenses, isLoading } = useFinanceBundle();
  const { create, update, remove } = useExpenseMutations();

  const [showAll, setShowAll] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const visible = useMemo(() => {
    const list = showAll ? expenses : expenses.filter((e) => dateToMonthKey(e.date) === month);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, showAll, month]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(expense: Expense) {
    setEditing(expense);
    setFormOpen(true);
  }

  function handleSubmit(input: ExpenseInput) {
    if (editing) {
      update.mutate({ id: editing.id, input }, { onSuccess: () => setFormOpen(false) });
    } else {
      create.mutate(input, { onSuccess: () => setFormOpen(false) });
    }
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
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        {showAll ? <h1 className="text-xl font-bold text-foreground">Gastos</h1> : <MonthSwitcher month={month} onChange={setMonth} />}
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Novo gasto
        </Button>
      </div>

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
            <Button type="button" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Novo gasto
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
          {visible.map((expense) => (
            <li key={expense.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{expense.description}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(expense.date)} · {EXPENSE_CATEGORY_LABELS[expense.category]} ·{' '}
                  {OWNER_LABELS[expense.paidBy]}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="tabular-nums-amount text-sm font-semibold text-foreground">
                  {formatBRL(expense.amount)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Editar gasto"
                  onClick={() => openEdit(expense)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Excluir gasto"
                  onClick={() => handleDelete(expense)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ExpenseFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        expense={editing}
        onSubmit={handleSubmit}
        isSaving={create.isPending || update.isPending}
      />
    </div>
  );
}

function formatDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}
