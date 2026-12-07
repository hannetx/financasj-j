import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { MonthSwitcher } from '../components/month-switcher';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Chip } from '../components/ui/chip';
import { Skeleton } from '../components/ui/skeleton';
import { EmptyState } from '../components/ui/empty-state';
import { Sparkline } from '../components/sparkline';
import { BillFormDialog } from '../components/bill-form-dialog';
import { useMonth } from '../context/MonthContext';
import { useBillEntryMutation, useBillMutations, useFinanceBundle } from '../hooks/useFinance';
import {
  addMonths,
  billAmountForMonth,
  billStatusForMonth,
  formatBRL,
  isBillActiveInMonth,
  parseAmount,
  totalFixedForMonth,
} from '../lib/finance';
import { BILL_CATEGORY_LABELS, OWNER_LABELS } from '../types/domain';
import type { Bill, BillCategory, BillEntry, MonthKey, Owner } from '../types/domain';
import type { BillInput } from '../lib/api';

const CATEGORIES = Object.keys(BILL_CATEGORY_LABELS) as BillCategory[];
const OWNER_FILTERS: Array<Owner | 'todos'> = ['todos', 'jo', 'joao', 'casal'];

export function Bills() {
  const { month, setMonth } = useMonth();
  const { bills, billEntries, isLoading } = useFinanceBundle();
  const { create, update, remove } = useBillMutations();
  const markEntry = useBillEntryMutation();

  const [ownerFilter, setOwnerFilter] = useState<Owner | 'todos'>('todos');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);

  const filteredBills = useMemo(
    () => (ownerFilter === 'todos' ? bills : bills.filter((b) => b.owner === ownerFilter)),
    [bills, ownerFilter],
  );

  const grouped = useMemo(() => {
    const map = new Map<BillCategory, Bill[]>();
    for (const cat of CATEGORIES) map.set(cat, []);
    for (const bill of filteredBills) {
      map.get(bill.category)?.push(bill);
    }
    return map;
  }, [filteredBills]);

  function openCreate() {
    setEditingBill(null);
    setFormOpen(true);
  }

  function openEdit(bill: Bill) {
    setEditingBill(bill);
    setFormOpen(true);
  }

  function handleSubmit(input: BillInput) {
    if (editingBill) {
      update.mutate({ id: editingBill.id, input }, { onSuccess: () => setFormOpen(false) });
    } else {
      create.mutate(input, { onSuccess: () => setFormOpen(false) });
    }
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
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <MonthSwitcher month={month} onChange={setMonth} />
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Nova conta
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {OWNER_FILTERS.map((f) => (
          <Chip key={f} selected={ownerFilter === f} onClick={() => setOwnerFilter(f)}>
            {f === 'todos' ? 'Todos' : OWNER_LABELS[f]}
          </Chip>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card px-4 py-3">
        <p className="text-sm text-muted-foreground">Total do mês ({ownerFilter === 'todos' ? 'todos' : OWNER_LABELS[ownerFilter]})</p>
        <p className="tabular-nums-amount text-2xl font-bold text-foreground">
          {formatBRL(totalFixedForMonth(filteredBills, billEntries, month))}
        </p>
      </div>

      {filteredBills.length === 0 ? (
        <EmptyState
          title="Nenhuma conta por aqui"
          description="Cadastre as contas fixas do casal para começar a acompanhar o mês."
          action={
            <Button type="button" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Nova conta
            </Button>
          }
        />
      ) : (
        CATEGORIES.map((cat) => {
          const list = grouped.get(cat) ?? [];
          if (list.length === 0) return null;
          return (
            <section key={cat} className="space-y-2">
              <h2 className="px-1 text-sm font-semibold text-muted-foreground">
                {BILL_CATEGORY_LABELS[cat]}
              </h2>
              <div className="space-y-2">
                {list.map((bill) => (
                  <BillRow
                    key={bill.id}
                    bill={bill}
                    month={month}
                    entries={billEntries}
                    onEdit={() => openEdit(bill)}
                    onDelete={() => handleDelete(bill)}
                    onSaveAmount={(amount) =>
                      markEntry.mutate({
                        billId: bill.id,
                        month,
                        changes: { amount },
                        fallbackAmount: bill.expectedAmount,
                      })
                    }
                    onToggleStatus={(status) =>
                      markEntry.mutate({
                        billId: bill.id,
                        month,
                        changes: { status },
                        fallbackAmount: bill.expectedAmount,
                      })
                    }
                  />
                ))}
              </div>
            </section>
          );
        })
      )}

      <BillFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        bill={editingBill}
        onSubmit={handleSubmit}
        isSaving={create.isPending || update.isPending}
      />
    </div>
  );
}

interface BillRowProps {
  bill: Bill;
  month: MonthKey;
  entries: BillEntry[];
  onEdit: () => void;
  onDelete: () => void;
  onSaveAmount: (amount: number) => void;
  onToggleStatus: (status: 'pendente' | 'pago') => void;
}

function BillRow({ bill, month, entries, onEdit, onDelete, onSaveAmount, onToggleStatus }: BillRowProps) {
  const [editingAmount, setEditingAmount] = useState(false);
  const [rawAmount, setRawAmount] = useState('');

  const active = isBillActiveInMonth(bill, month);
  const amount = billAmountForMonth(bill, month, entries);
  const status = billStatusForMonth(bill, month, entries);

  const history = Array.from({ length: 6 }, (_, i) => {
    const m = addMonths(month, -(5 - i));
    return isBillActiveInMonth(bill, m) ? billAmountForMonth(bill, m, entries) : 0;
  });

  function startEditing() {
    setRawAmount(String(amount).replace('.', ','));
    setEditingAmount(true);
  }

  function saveAmount() {
    const value = parseAmount(rawAmount);
    if (value > 0) onSaveAmount(value);
    setEditingAmount(false);
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-medium text-foreground">{bill.name}</p>
          {!active && <Badge variant="secondary">Inativa</Badge>}
        </div>
        <p className="text-xs text-muted-foreground">
          {OWNER_LABELS[bill.owner]} · dia {bill.dueDay}
          {bill.endMonth && ` · até ${bill.endMonth}`}
        </p>
      </div>

      <Sparkline values={history} className="hidden sm:block" />

      <div className="flex flex-col items-end gap-1">
        {editingAmount ? (
          <input
            autoFocus
            inputMode="decimal"
            value={rawAmount}
            onChange={(e) => setRawAmount(e.target.value)}
            onBlur={saveAmount}
            onKeyDown={(e) => e.key === 'Enter' && saveAmount()}
            className="w-24 rounded-lg border border-input bg-background px-2 py-1 text-right text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        ) : (
          <button
            type="button"
            onClick={startEditing}
            className="tabular-nums-amount text-sm font-semibold text-foreground underline-offset-2 hover:underline"
            title="Editar valor real do mês"
          >
            {formatBRL(amount)}
          </button>
        )}
        <button
          type="button"
          onClick={() => onToggleStatus(status === 'pago' ? 'pendente' : 'pago')}
          className="focus-visible:outline-none"
        >
          <Badge variant={status === 'pago' ? 'success' : 'outline'}>
            {status === 'pago' ? 'Pago' : 'Pendente'}
          </Badge>
        </button>
      </div>

      <div className="flex shrink-0 flex-col gap-1">
        <Button type="button" variant="ghost" size="icon" aria-label="Editar conta" onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Excluir conta"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  );
}
