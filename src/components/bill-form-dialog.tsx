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
import { Switch } from './ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { BILL_CATEGORY_LABELS, OWNER_LABELS } from '../types/domain';
import type { Bill, BillCategory, Owner } from '../types/domain';
import type { BillInput } from '../lib/api';
import { formatBRL, parseAmount } from '../lib/finance';

const CATEGORIES = Object.keys(BILL_CATEGORY_LABELS) as BillCategory[];
const OWNERS: Owner[] = ['casal', 'jo', 'joao'];

interface BillFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bill?: Bill | null;
  onSubmit: (input: BillInput) => void;
  isSaving?: boolean;
}

export function BillFormDialog({ open, onOpenChange, bill, onSubmit, isSaving }: BillFormDialogProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<BillCategory>('outros');
  const [owner, setOwner] = useState<Owner>('casal');
  const [dueDay, setDueDay] = useState('1');
  const [rawAmount, setRawAmount] = useState('');
  const [active, setActive] = useState(true);
  const [hasEndMonth, setHasEndMonth] = useState(false);
  const [endMonth, setEndMonth] = useState('');

  useEffect(() => {
    if (open) {
      setName(bill?.name ?? '');
      setCategory(bill?.category ?? 'outros');
      setOwner(bill?.owner ?? 'casal');
      setDueDay(String(bill?.dueDay ?? 1));
      setRawAmount(bill ? String(bill.expectedAmount).replace('.', ',') : '');
      setActive(bill?.active ?? true);
      setHasEndMonth(!!bill?.endMonth);
      setEndMonth(bill?.endMonth ?? '');
    }
  }, [open, bill]);

  const amount = parseAmount(rawAmount);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || amount <= 0) return;
    onSubmit({
      name: name.trim(),
      category,
      owner,
      dueDay: Number(dueDay),
      expectedAmount: amount,
      active,
      endMonth: hasEndMonth && endMonth ? endMonth : null,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{bill ? 'Editar conta' : 'Nova conta fixa'}</DialogTitle>
          <DialogDescription>
            Defina nome, categoria, responsável, dia de vencimento e valor previsto.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bill-name">Nome</Label>
            <Input
              id="bill-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Aluguel"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="bill-category">Categoria</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as BillCategory)}>
                <SelectTrigger id="bill-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {BILL_CATEGORY_LABELS[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bill-due-day">Dia de vencimento</Label>
              <Input
                id="bill-due-day"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Responsável</Label>
            <div className="flex flex-wrap gap-2">
              {OWNERS.map((o) => (
                <Chip key={o} selected={owner === o} onClick={() => setOwner(o)}>
                  {OWNER_LABELS[o]}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bill-amount">Valor previsto</Label>
            <Input
              id="bill-amount"
              inputMode="decimal"
              value={rawAmount}
              onChange={(e) => setRawAmount(e.target.value)}
              placeholder="0,00"
              required
            />
            {amount > 0 && <p className="text-xs text-muted-foreground">{formatBRL(amount)}</p>}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3">
            <div>
              <p className="text-sm font-medium text-foreground">Conta ativa</p>
              <p className="text-xs text-muted-foreground">Contas inativas não entram nos cálculos</p>
            </div>
            <Switch checked={active} onCheckedChange={setActive} />
          </div>

          <div className="space-y-3 rounded-xl border border-border px-3.5 py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Tem data de término</p>
                <p className="text-xs text-muted-foreground">Para parcelas e empréstimos</p>
              </div>
              <Switch checked={hasEndMonth} onCheckedChange={setHasEndMonth} />
            </div>
            {hasEndMonth && (
              <div className="space-y-2">
                <Label htmlFor="bill-end-month">Último mês cobrado</Label>
                <Input
                  id="bill-end-month"
                  type="month"
                  value={endMonth}
                  onChange={(e) => setEndMonth(e.target.value)}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSaving || !name.trim() || amount <= 0}>
              {isSaving ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
