import { useEffect, useState, type FormEvent } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { Chip } from './ui/chip';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { useQuickExpense } from '../context/QuickExpenseContext';
import { useExpenseMutations, useFinanceBundle } from '../hooks/useFinance';
import { formatBRL, parseAmount } from '../lib/finance';
import { getCategoryLabel, getCategoryOptions } from '../lib/categories';
import { OWNER_LABELS } from '../types/domain';
import type { Owner } from '../types/domain';

const OWNERS: Owner[] = ['casal', 'jo', 'joao'];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function QuickExpenseDialog() {
  const { open, closeDialog } = useQuickExpense();
  const { create } = useExpenseMutations();
  const { categories } = useFinanceBundle();
  const categoryOptions = getCategoryOptions(categories);

  const [rawValue, setRawValue] = useState('');
  const [category, setCategory] = useState('');
  const [paidBy, setPaidBy] = useState<Owner>('casal');
  const [date, setDate] = useState(todayIso());
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (open) {
      setRawValue('');
      setCategory(getCategoryOptions(categories)[0]?.value ?? '');
      setPaidBy('casal');
      setDate(todayIso());
      setDescription('');
    }
  }, [open, categories]);

  const amount = parseAmount(rawValue);
  const categoryLabel = getCategoryLabel(categories, category);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (amount <= 0) return;
    create.mutate(
      {
        date,
        description: description.trim() || categoryLabel,
        category,
        amount,
        paidBy,
      },
      { onSuccess: closeDialog },
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && closeDialog()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo gasto</DialogTitle>
          <DialogDescription>Lance um gasto variável em poucos toques.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col items-center gap-1 py-2">
            <span className="text-sm text-muted-foreground">Valor</span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-muted-foreground">R$</span>
              <input
                autoFocus
                inputMode="decimal"
                placeholder="0,00"
                value={rawValue}
                onChange={(e) => setRawValue(e.target.value)}
                className="tabular-nums-amount w-44 border-0 bg-transparent text-center text-4xl font-bold text-foreground outline-none placeholder:text-muted-foreground/40"
              />
            </div>
            {amount > 0 && (
              <span className="text-xs text-muted-foreground">{formatBRL(amount)}</span>
            )}
          </div>

          <div className="space-y-2">
            <Label>Categoria</Label>
            <div className="flex flex-wrap gap-2">
              {categoryOptions.map((opt) => (
                <Chip key={opt.value} selected={category === opt.value} onClick={() => setCategory(opt.value)}>
                  {opt.label}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Quem pagou</Label>
            <div className="flex flex-wrap gap-2">
              {OWNERS.map((owner) => (
                <Chip key={owner} selected={paidBy === owner} onClick={() => setPaidBy(owner)}>
                  {OWNER_LABELS[owner]}
                </Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="quick-expense-date">Data</Label>
              <input
                id="quick-expense-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quick-expense-desc">Descrição (opcional)</Label>
              <input
                id="quick-expense-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={categoryLabel}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={amount <= 0 || create.isPending}>
            {create.isPending ? 'Salvando…' : 'Salvar gasto'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
