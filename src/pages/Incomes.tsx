import { Plus, Trash2 } from 'lucide-react';
import { PageMonthHeader } from '../components/year-month-nav';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { EmptyState } from '../components/ui/empty-state';
import { SheetCheckbox, SheetInput, SheetSelect, SheetTable, SheetTd, SheetTh } from '../components/ui/sheet-cell';
import { useMonth } from '../context/MonthContext';
import { useFinanceBundle, useIncomeEntryMutation, useIncomeMutations } from '../hooks/useFinance';
import { incomeAmountForMonth } from '../lib/finance';
import { INCOME_KIND_LABELS, OWNER_LABELS } from '../types/domain';
import type { Income, IncomeEntry, IncomeKind, Owner } from '../types/domain';
import type { IncomeInput } from '../context/DataContext';

const KIND_OPTIONS = Object.entries(INCOME_KIND_LABELS).map(([value, label]) => ({ value, label }));
const OWNER_OPTIONS = Object.entries(OWNER_LABELS).map(([value, label]) => ({ value, label }));

function incomeToInput(income: Income): IncomeInput {
  const { id: _id, ...rest } = income;
  return rest;
}

export function Incomes() {
  const { month } = useMonth();
  const { incomes, incomeEntries, isLoading } = useFinanceBundle();
  const { create, update, remove } = useIncomeMutations();
  const markEntry = useIncomeEntryMutation();

  const cashIncomes = incomes.filter((i) => !i.isBenefit);
  const benefitIncomes = incomes.filter((i) => i.isBenefit);

  function patchIncome(income: Income, patch: Partial<IncomeInput>) {
    update.mutate({ id: income.id, input: { ...incomeToInput(income), ...patch } });
  }

  function patchMonthAmount(income: Income, amount: number) {
    const current = incomeAmountForMonth(income, month, incomeEntries);
    markEntry.mutate({
      incomeId: income.id,
      month,
      changes: { amount },
      fallbackAmount: current,
    });
  }

  function addRow(isBenefit: boolean) {
    create.mutate({
      name: isBenefit ? 'Novo benefício' : 'Nova renda',
      owner: 'casal',
      amount: 0,
      day: 1,
      kind: 'fixa',
      uncertainFrom: null,
      endMonth: null,
      isBenefit,
    });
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
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageMonthHeader />

      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-muted-foreground">Em dinheiro</h2>
          <Button type="button" size="sm" variant="outline" onClick={() => addRow(false)}>
            <Plus className="h-4 w-4" />
            Nova renda
          </Button>
        </div>
        {cashIncomes.length === 0 ? (
          <EmptyState title="Nenhuma renda em dinheiro cadastrada" />
        ) : (
          <IncomeSheet
            incomes={cashIncomes}
            incomeEntries={incomeEntries}
            month={month}
            onPatch={patchIncome}
            onPatchMonthAmount={patchMonthAmount}
            onDelete={handleDelete}
          />
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-muted-foreground">Benefícios</h2>
          <Button type="button" size="sm" variant="outline" onClick={() => addRow(true)}>
            <Plus className="h-4 w-4" />
            Novo benefício
          </Button>
        </div>
        {benefitIncomes.length === 0 ? (
          <EmptyState title="Nenhum benefício cadastrado" />
        ) : (
          <IncomeSheet
            incomes={benefitIncomes}
            incomeEntries={incomeEntries}
            month={month}
            onPatch={patchIncome}
            onPatchMonthAmount={patchMonthAmount}
            onDelete={handleDelete}
          />
        )}
      </section>
    </div>
  );
}

function IncomeSheet({
  incomes,
  incomeEntries,
  month,
  onPatch,
  onPatchMonthAmount,
  onDelete,
}: {
  incomes: Income[];
  incomeEntries: IncomeEntry[];
  month: string;
  onPatch: (income: Income, patch: Partial<IncomeInput>) => void;
  onPatchMonthAmount: (income: Income, amount: number) => void;
  onDelete: (income: Income) => void;
}) {
  return (
    <SheetTable>
      <thead>
        <tr>
          <SheetTh>Nome</SheetTh>
          <SheetTh>Responsável</SheetTh>
          <SheetTh>Valor do mês</SheetTh>
          <SheetTh>Dia</SheetTh>
          <SheetTh>Tipo</SheetTh>
          <SheetTh>Incerta desde</SheetTh>
          <SheetTh>Até</SheetTh>
          <SheetTh>Benefício</SheetTh>
          <SheetTh className="text-right">Excluir</SheetTh>
        </tr>
      </thead>
      <tbody>
        {incomes.map((income) => {
          const amount = incomeAmountForMonth(income, month, incomeEntries);
          return (
            <tr key={income.id}>
              <SheetTd className="min-w-[10rem]">
                <SheetInput
                  value={income.name}
                  onChange={(e) => onPatch(income, { name: e.target.value })}
                />
              </SheetTd>
              <SheetTd>
                <SheetSelect
                  className="min-w-[6.5rem]"
                  value={income.owner}
                  options={OWNER_OPTIONS}
                  onChange={(e) => onPatch(income, { owner: e.target.value as Owner })}
                />
              </SheetTd>
              <SheetTd>
                <SheetInput
                  type="number"
                  min={0}
                  step="0.01"
                  className="w-28 text-right tabular-nums-amount"
                  value={amount}
                  onChange={(e) => onPatchMonthAmount(income, Number(e.target.value) || 0)}
                />
              </SheetTd>
              <SheetTd>
                <SheetInput
                  type="number"
                  min={1}
                  max={31}
                  className="w-16 text-right tabular-nums-amount"
                  value={income.day}
                  onChange={(e) => onPatch(income, { day: Number(e.target.value) || 1 })}
                />
              </SheetTd>
              <SheetTd>
                <SheetSelect
                  className="min-w-[8rem]"
                  value={income.kind}
                  options={KIND_OPTIONS}
                  onChange={(e) => onPatch(income, { kind: e.target.value as IncomeKind })}
                />
              </SheetTd>
              <SheetTd>
                <SheetInput
                  type="month"
                  className="w-32"
                  disabled={income.kind !== 'incerta'}
                  value={income.uncertainFrom ?? ''}
                  onChange={(e) => onPatch(income, { uncertainFrom: e.target.value || null })}
                />
              </SheetTd>
              <SheetTd>
                <SheetInput
                  type="month"
                  className="w-32"
                  value={income.endMonth ?? ''}
                  onChange={(e) => onPatch(income, { endMonth: e.target.value || null })}
                />
              </SheetTd>
              <SheetTd className="text-center">
                <SheetCheckbox
                  checked={income.isBenefit}
                  onChange={(e) => onPatch(income, { isBenefit: e.target.checked })}
                />
              </SheetTd>
              <SheetTd className="text-right">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Excluir renda"
                  onClick={() => onDelete(income)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </SheetTd>
            </tr>
          );
        })}
      </tbody>
    </SheetTable>
  );
}
