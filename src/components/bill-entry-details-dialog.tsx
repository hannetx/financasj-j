import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './ui/dialog';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { SheetInput, SheetSelect } from './ui/sheet-cell';
import { getCategoryOptions } from '../lib/categories';
import { formatBRL } from '../lib/finance';
import type { BillEntryItem, Category } from '../types/domain';

function newItemId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface BillEntryDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  billName: string;
  monthLabel: string;
  defaultCategory: string;
  categories: Category[];
  note: string | null | undefined;
  items: BillEntryItem[] | null | undefined;
  onSave: (changes: { note: string | null; items: BillEntryItem[] | null }) => void;
}

export function BillEntryDetailsDialog({
  open,
  onOpenChange,
  billName,
  monthLabel,
  defaultCategory,
  categories,
  note,
  items,
  onSave,
}: BillEntryDetailsDialogProps) {
  const categoryOptions = getCategoryOptions(categories);
  const [localNote, setLocalNote] = useState('');
  const [localItems, setLocalItems] = useState<BillEntryItem[]>([]);

  useEffect(() => {
    if (open) {
      setLocalNote(note ?? '');
      setLocalItems(items ?? []);
    }
  }, [open, note, items]);

  const total = localItems.reduce((sum, item) => sum + item.amount, 0);

  function addItem() {
    setLocalItems((prev) => [
      ...prev,
      { id: newItemId(), description: '', amount: 0, category: defaultCategory },
    ]);
  }

  function updateItem(id: string, patch: Partial<BillEntryItem>) {
    setLocalItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function removeItem(id: string) {
    setLocalItems((prev) => prev.filter((item) => item.id !== id));
  }

  function handleSave() {
    onSave({
      note: localNote.trim() || null,
      items: localItems.length > 0 ? localItems : null,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{billName}</DialogTitle>
          <DialogDescription>
            Itens e anotações da fatura em {monthLabel}. Com itens cadastrados, o valor do mês vira
            a soma deles automaticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bill-entry-note">Anotações</Label>
            <textarea
              id="bill-entry-note"
              value={localNote}
              onChange={(e) => setLocalNote(e.target.value)}
              placeholder="Ex.: fatura veio mais alta por causa da viagem…"
              rows={3}
              className="flex w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Itens da fatura</Label>
              <Button type="button" size="sm" variant="outline" onClick={addItem}>
                <Plus className="h-3.5 w-3.5" />
                Item
              </Button>
            </div>

            {localItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-3.5 py-4 text-center text-sm text-muted-foreground">
                Sem itens — o valor do mês fica editável direto na tabela.
              </p>
            ) : (
              <div className="space-y-2">
                {localItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 rounded-xl border border-border p-2">
                    <SheetInput
                      className="flex-1"
                      placeholder="Descrição"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    />
                    <SheetSelect
                      className="w-36 shrink-0"
                      options={categoryOptions}
                      value={item.category}
                      onChange={(e) => updateItem(item.id, { category: e.target.value })}
                    />
                    <SheetInput
                      type="number"
                      min={0}
                      step="0.01"
                      className="w-24 shrink-0 text-right tabular-nums-amount"
                      value={item.amount}
                      onChange={(e) => updateItem(item.id, { amount: Number(e.target.value) || 0 })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remover item"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
                <div className="flex items-center justify-between px-1 text-sm font-semibold text-foreground">
                  <span>Total</span>
                  <span className="tabular-nums-amount">{formatBRL(total)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSave}>
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
