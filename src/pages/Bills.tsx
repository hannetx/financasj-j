import { Fragment, useMemo, useState } from 'react';
import { ListPlus, Plus, Trash2 } from 'lucide-react';
import { PageMonthHeader } from '../components/year-month-nav';
import { Button } from '../components/ui/button';
import { Chip } from '../components/ui/chip';
import { Skeleton } from '../components/ui/skeleton';
import { EmptyState } from '../components/ui/empty-state';
import { SheetCheckbox, SheetInput, SheetSelect, SheetTable, SheetTd, SheetTh } from '../components/ui/sheet-cell';
import { BillEntryDetailsDialog } from '../components/bill-entry-details-dialog';
import { useMonth } from '../context/MonthContext';
import { useBillEntryMutation, useBillMutations, useFinanceBundle } from '../hooks/useFinance';
import {
  billAmountForMonth,
  billHasNoValueForMonth,
  billStatusForMonth,
  formatBRL,
  formatMonthLabel,
  totalFixedForMonth,
} from '../lib/finance';
import { getCategoryOptions } from '../lib/categories';
import { OWNER_LABELS } from '../types/domain';
import type { Bill, Category, Owner } from '../types/domain';
import type { BillInput } from '../context/DataContext';

const OWNER_OPTIONS = Object.entries(OWNER_LABELS).map(([value, label]) => ({ value, label }));
const OWNER_FILTERS: Array<Owner | 'todos'> = ['todos', 'jo', 'joao', 'casal'];

function billToInput(bill: Bill): BillInput {
  const { id: _id, ...rest } = bill;
  return rest;
}

export function Bills() {
  const { month } = useMonth();
  const { bills, billEntries, categories, isLoading } = useFinanceBundle();
  const { create, update, remove } = useBillMutations();
  const markEntry = useBillEntryMutation();

  const [ownerFilter, setOwnerFilter] = useState<Owner | 'todos'>('todos');
  const [detailsBill, setDetailsBill] = useState<Bill | null>(null);

  const categoryOptions = getCategoryOptions(categories);

  const filteredBills = useMemo(
    () => (ownerFilter === 'todos' ? bills : bills.filter((b) => b.owner === ownerFilter)),
    [bills, ownerFilter],
  );

  // Agrupa as contas por categoria (na ordem cadastrada em Categorias) pra ficar
  // mais fácil de bater o olho, tipo "Moradia", "Cartões" etc., com subtotal por grupo.
  const billGroups = useMemo(() => {
    const byCategory = new Map<string, Bill[]>();
    for (const bill of filteredBills) {
      const list = byCategory.get(bill.category) ?? [];
      list.push(bill);
      byCategory.set(bill.category, list);
    }
    const ordered: { category: Category; bills: Bill[] }[] = [];
    for (const cat of categories) {
      const list = byCategory.get(cat.id);
      if (list && list.length > 0) ordered.push({ category: cat, bills: list });
    }
    for (const [catId, list] of byCategory) {
      if (!categories.some((c) => c.id === catId)) {
        ordered.push({ category: { id: catId, name: catId, parentId: null }, bills: list });
      }
    }
    return ordered;
  }, [filteredBills, categories]);

  function patchBill(bill: Bill, patch: Partial<BillInput>) {
    update.mutate({ id: bill.id, input: { ...billToInput(bill), ...patch } });
  }

  function addRow() {
    create.mutate({
      name: 'Nova conta',
      category: categoryOptions[0]?.value ?? 'outros',
      owner: 'casal',
      dueDay: 1,
      expectedAmount: 0,
      active: true,
      endMonth: null,
    });
  }

  function handleDelete(bill: Bill) {
    if (window.confirm(`Excluir a conta "${bill.name}"? Essa ação não pode ser desfeita.`)) {
      remove.mutate(bill.id);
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

  const detailsEntry = detailsBill
    ? billEntries.find((e) => e.billId === detailsBill.id && e.month === month)
    : undefined;

  return (
    <div className="space-y-5">
      <PageMonthHeader>
        <Button type="button" size="sm" onClick={addRow}>
          <Plus className="h-4 w-4" />
          Nova conta
        </Button>
      </PageMonthHeader>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {OWNER_FILTERS.map((f) => (
          <Chip key={f} selected={ownerFilter === f} onClick={() => setOwnerFilter(f)}>
            {f === 'todos' ? 'Todos' : OWNER_LABELS[f]}
          </Chip>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card px-4 py-3">
        <p className="text-sm text-muted-foreground">
          Total do mês ({ownerFilter === 'todos' ? 'todos' : OWNER_LABELS[ownerFilter]})
        </p>
        <p className="tabular-nums-amount text-2xl font-bold text-foreground">
          {formatBRL(totalFixedForMonth(filteredBills, billEntries, month))}
        </p>
      </div>

      {filteredBills.length === 0 ? (
        <EmptyState
          title="Nenhuma conta por aqui"
          description="Cadastre as contas fixas do casal para começar a acompanhar o mês."
          action={
            <Button type="button" size="sm" onClick={addRow}>
              <Plus className="h-4 w-4" />
              Nova conta
            </Button>
          }
        />
      ) : (
        <SheetTable>
          <thead>
            <tr>
              <SheetTh>Nome</SheetTh>
              <SheetTh>Categoria</SheetTh>
              <SheetTh>Responsável</SheetTh>
              <SheetTh>Dia</SheetTh>
              <SheetTh>Valor do mês</SheetTh>
              <SheetTh>Status</SheetTh>
              <SheetTh title='Quando marcado, o valor se repete nos meses seguintes até você mudar de novo. Desmarque pra contas irregulares (ex.: compras no cartão) — aí cada mês fica em branco até você preencher.'>
                Continua
              </SheetTh>
              <SheetTh>Ativa</SheetTh>
              <SheetTh>Até</SheetTh>
              <SheetTh className="text-right">Excluir</SheetTh>
            </tr>
          </thead>
          <tbody>
            {billGroups.map(({ category, bills: groupBills }) => {
              const groupTotal = groupBills.reduce(
                (sum, b) => sum + billAmountForMonth(b, month, billEntries),
                0,
              );
              return (
                <Fragment key={category.id}>
                  <tr className="bg-muted/30">
                    <td colSpan={9} className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {category.name}
                    </td>
                    <td className="px-2 py-1.5 text-right text-xs font-semibold tabular-nums-amount text-muted-foreground">
                      {formatBRL(groupTotal)}
                    </td>
                  </tr>
                  {groupBills.map((bill) => {
                    const amount = billAmountForMonth(bill, month, billEntries);
                    const status = billStatusForMonth(bill, month, billEntries);
                    const entry = billEntries.find((e) => e.billId === bill.id && e.month === month);
                    const hasItems = !!entry?.items && entry.items.length > 0;
                    const hasNote = !!entry?.note;
                    const continua = bill.carryForward !== false;
                    const noValueYet = billHasNoValueForMonth(bill, month, billEntries);
                    return (
                      <tr key={bill.id}>
                        <SheetTd className="min-w-[10rem]">
                          <SheetInput
                            value={bill.name}
                            onChange={(e) => patchBill(bill, { name: e.target.value })}
                          />
                        </SheetTd>
                        <SheetTd>
                          <SheetSelect
                            className="min-w-[9rem]"
                            value={bill.category}
                            options={categoryOptions}
                            onChange={(e) => patchBill(bill, { category: e.target.value })}
                          />
                        </SheetTd>
                        <SheetTd>
                          <SheetSelect
                            className="min-w-[6.5rem]"
                            value={bill.owner}
                            options={OWNER_OPTIONS}
                            onChange={(e) => patchBill(bill, { owner: e.target.value as Owner })}
                          />
                        </SheetTd>
                        <SheetTd>
                          <SheetInput
                            type="number"
                            min={1}
                            max={31}
                            className="w-16 text-right tabular-nums-amount"
                            value={bill.dueDay}
                            onChange={(e) => patchBill(bill, { dueDay: Number(e.target.value) || 1 })}
                          />
                        </SheetTd>
                        <SheetTd>
                          <div className="flex items-center gap-1">
                            <SheetInput
                              type="number"
                              min={0}
                              step="0.01"
                              disabled={hasItems}
                              placeholder={noValueYet ? '0,00' : undefined}
                              title={
                                hasItems
                                  ? 'Calculado a partir dos itens da fatura'
                                  : noValueYet
                                    ? 'Essa conta não repete valor sozinha — defina quanto foi gasto neste mês'
                                    : undefined
                              }
                              className={`w-28 text-right tabular-nums-amount disabled:opacity-70 ${
                                noValueYet ? 'border-amber-500/60 bg-amber-500/10 focus:border-amber-500' : ''
                              }`}
                              value={noValueYet ? '' : amount}
                              onChange={(e) =>
                                markEntry.mutate({
                                  billId: bill.id,
                                  month,
                                  changes: { amount: Number(e.target.value) || 0 },
                                  fallbackAmount: amount,
                                })
                              }
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Detalhar fatura do mês"
                              title="Itens e anotações da fatura"
                              onClick={() => setDetailsBill(bill)}
                              className={hasItems || hasNote ? 'text-primary' : 'text-muted-foreground'}
                            >
                              <ListPlus className="h-4 w-4" />
                            </Button>
                          </div>
                        </SheetTd>
                        <SheetTd>
                          <SheetSelect
                            className="min-w-[6.5rem]"
                            value={status}
                            options={[
                              { value: 'pendente', label: 'Pendente' },
                              { value: 'pago', label: 'Pago' },
                            ]}
                            onChange={(e) =>
                              markEntry.mutate({
                                billId: bill.id,
                                month,
                                changes: { status: e.target.value as 'pendente' | 'pago' },
                                fallbackAmount: amount,
                              })
                            }
                          />
                        </SheetTd>
                        <SheetTd className="text-center">
                          <SheetCheckbox
                            checked={continua}
                            onChange={(e) => patchBill(bill, { carryForward: e.target.checked })}
                          />
                        </SheetTd>
                        <SheetTd className="text-center">
                          <SheetCheckbox
                            checked={bill.active}
                            onChange={(e) => patchBill(bill, { active: e.target.checked })}
                          />
                        </SheetTd>
                        <SheetTd>
                          <SheetInput
                            type="month"
                            className="w-32"
                            value={bill.endMonth ?? ''}
                            onChange={(e) => patchBill(bill, { endMonth: e.target.value || null })}
                          />
                        </SheetTd>
                        <SheetTd className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Excluir conta"
                            onClick={() => handleDelete(bill)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </SheetTd>
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </SheetTable>
      )}

      {detailsBill && (
        <BillEntryDetailsDialog
          open={!!detailsBill}
          onOpenChange={(open) => !open && setDetailsBill(null)}
          billName={detailsBill.name}
          monthLabel={formatMonthLabel(month)}
          defaultCategory={detailsBill.category}
          categories={categories}
          note={detailsEntry?.note}
          items={detailsEntry?.items}
          onSave={(changes) =>
            markEntry.mutate({
              billId: detailsBill.id,
              month,
              changes,
              fallbackAmount: billAmountForMonth(detailsBill, month, billEntries),
            })
          }
        />
      )}
    </div>
  );
}
