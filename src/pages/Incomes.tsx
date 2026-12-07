import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { EmptyState } from '../components/ui/empty-state';
import { IncomeFormDialog } from '../components/income-form-dialog';
import { useFinanceBundle, useIncomeMutations } from '../hooks/useFinance';
import { formatBRL } from '../lib/finance';
import { INCOME_KIND_LABELS, OWNER_LABELS } from '../types/domain';
import type { Income } from '../types/domain';
import type { IncomeInput } from '../lib/api';

export function Incomes() {
  const { incomes, isLoading } = useFinanceBundle();
  const { create, update, remove } = useIncomeMutations();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);

  const cashIncomes = incomes.filter((i) => !i.isBenefit);
  const benefitIncomes = incomes.filter((i) => i.isBenefit);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(income: Income) {
    setEditing(income);
    setFormOpen(true);
  }

  function handleSubmit(input: IncomeInput) {
    if (editing) {
      update.mutate({ id: editing.id, input }, { onSuccess: () => setFormOpen(false) });
    } else {
      create.mutate(input, { onSuccess: () => setFormOpen(false) });
    }
  }

  function handleDelete(income: Income) {
    if (window.confirm(`Excluir a renda "${income.name}"?`)) {
      remove.mutate(income.id);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground">Rendas</h1>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Nova renda
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Em dinheiro</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {cashIncomes.length === 0 ? (
            <EmptyState title="Nenhuma renda em dinheiro cadastrada" />
          ) : (
            <ul className="divide-y divide-border">
              {cashIncomes.map((income) => (
                <IncomeRow key={income.id} income={income} onEdit={() => openEdit(income)} onDelete={() => handleDelete(income)} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Benefícios</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {benefitIncomes.length === 0 ? (
            <EmptyState title="Nenhum benefício cadastrado" />
          ) : (
            <ul className="divide-y divide-border">
              {benefitIncomes.map((income) => (
                <IncomeRow key={income.id} income={income} onEdit={() => openEdit(income)} onDelete={() => handleDelete(income)} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <IncomeFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        income={editing}
        onSubmit={handleSubmit}
        isSaving={create.isPending || update.isPending}
      />
    </div>
  );
}

function IncomeRow({
  income,
  onEdit,
  onDelete,
}: {
  income: Income;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium text-foreground">{income.name}</p>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {OWNER_LABELS[income.owner]} · dia {income.day}
          <Badge variant="outline">{INCOME_KIND_LABELS[income.kind]}</Badge>
          {income.endMonth && <span>· até {income.endMonth}</span>}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="tabular-nums-amount text-sm font-semibold text-foreground">
          {formatBRL(income.amount)}
        </span>
        <Button type="button" variant="ghost" size="icon" aria-label="Editar renda" onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Excluir renda" onClick={onDelete}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </li>
  );
}
