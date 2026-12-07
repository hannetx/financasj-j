import { useEffect, useState, type FormEvent } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Chip } from './ui/chip';
import { EXPENSE_CATEGORY_LABELS, OWNER_LABELS } from '../types/domain';
import type { Expense, ExpenseCategory, Owner } from '../types/domain';
import type { ExpenseInput } from '../lib/api';
import { formatBRL, parseAmount } from '../lib/finance';

const CATEGORIES = Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[];
const OWNERS: Owner[] = ['casal', 'jo', 'joao'];

interface ExpenseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
  onSubmit: (input: ExpenseInput) => void;
  isSaving?: boolean;
}

export function ExpenseFormDialog({ open, onOpenChange, expense, onSubmit, isSaving }: ExpenseFormDialogProps) {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('mercado');
  const [paidBy, setPaidBy] = useState<Owner>('casal');
  const [date, setDate] = useState('');
  const [rawAmount, setRawAmount] = useState('');

  useEffect(() => {
    if (open) {
      setDescription(expense?.description ?? '');
      setCategory(expense?.category ?? 'mercado');
      setPaidBy(expense?.paidBy ?? 'casal');
      setDate(expense?.date ?? new Date().toISOString().slice(0, 10));
      setRawAmount(expense ? String(expense.amount).replace('.', ',') : '');
    }
  }, [open, expense]);

  const amount = parseAmount(rawAmount);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (amount <= 0) return;
    onSubmit({
      date,
      description: description.trim() || EXPENSE_CATEGORY_LABELS[category],
      category,
      amount,
      paidBy,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{expense ? 'Editar gasto' : 'Novo gasto'}</DialogTitle>
          <DialogDescription>Gastos variáveis do dia a dia do casal.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="expense-amount">Valor</Label>
              <Input
                id="expense-amount"
                inputMode="decimal"
                value={rawAmount}
                onChange={(e) => setRawAmount(e.target.value)}
                placeholder="0,00"
                required
              />
              {amount > 0 && <p className="text-xs text-muted-foreground">{formatBRL(amount)}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense-date">Data</Label>
              <Input
                id="expense-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="expense-desc">Descrição</Label>
            <Input
              id="expense-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={EXPENSE_CATEGORY_LABELS[category]}
            />
          </div>

          <div className="space-y-2">
            <Label>Categoria</Label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Chip key={cat} selected={category === cat} onClick={() => setCategory(cat)}>
                  {EXPENSE_CATEGORY_LABELS[cat]}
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

          <DialogFooter>
            <Button type="submit" disabled={isSaving || amount <= 0}>
              {isSaving ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
