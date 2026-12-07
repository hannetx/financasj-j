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
import { INCOME_KIND_LABELS, OWNER_LABELS } from '../types/domain';
import type { Income, IncomeKind, Owner } from '../types/domain';
import type { IncomeInput } from '../lib/api';
import { formatBRL, parseAmount } from '../lib/finance';

const KINDS = Object.keys(INCOME_KIND_LABELS) as IncomeKind[];
const OWNERS: Owner[] = ['jo', 'joao', 'casal'];

interface IncomeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  income?: Income | null;
  onSubmit: (input: IncomeInput) => void;
  isSaving?: boolean;
}

export function IncomeFormDialog({ open, onOpenChange, income, onSubmit, isSaving }: IncomeFormDialogProps) {
  const [name, setName] = useState('');
  const [owner, setOwner] = useState<Owner>('casal');
  const [rawAmount, setRawAmount] = useState('');
  const [day, setDay] = useState('1');
  const [kind, setKind] = useState<IncomeKind>('fixa');
  const [isBenefit, setIsBenefit] = useState(false);
  const [uncertainFrom, setUncertainFrom] = useState('');
  const [hasEndMonth, setHasEndMonth] = useState(false);
  const [endMonth, setEndMonth] = useState('');

  useEffect(() => {
    if (open) {
      setName(income?.name ?? '');
      setOwner(income?.owner ?? 'casal');
      setRawAmount(income ? String(income.amount).replace('.', ',') : '');
      setDay(String(income?.day ?? 1));
      setKind(income?.kind ?? 'fixa');
      setIsBenefit(income?.isBenefit ?? false);
      setUncertainFrom(income?.uncertainFrom ?? '');
      setHasEndMonth(!!income?.endMonth);
      setEndMonth(income?.endMonth ?? '');
    }
  }, [open, income]);

  const amount = parseAmount(rawAmount);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || amount <= 0) return;
    onSubmit({
      name: name.trim(),
      owner,
      amount,
      day: Number(day),
      kind,
      uncertainFrom: kind === 'incerta' && uncertainFrom ? uncertainFrom : null,
      endMonth: hasEndMonth && endMonth ? endMonth : null,
      isBenefit,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{income ? 'Editar renda' : 'Nova renda'}</DialogTitle>
          <DialogDescription>
            Rendas em dinheiro entram na sobra do mês. Benefícios (vale, flash) ficam separados.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="income-name">Nome</Label>
            <Input
              id="income-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Salário"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="income-amount">Valor</Label>
              <Input
                id="income-amount"
                inputMode="decimal"
                value={rawAmount}
                onChange={(e) => setRawAmount(e.target.value)}
                placeholder="0,00"
                required
              />
              {amount > 0 && <p className="text-xs text-muted-foreground">{formatBRL(amount)}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="income-day">Dia em que entra</Label>
              <Input
                id="income-day"
                type="number"
                min={1}
                max={31}
                value={day}
                onChange={(e) => setDay(e.target.value)}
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
            <Label>Tipo</Label>
            <div className="flex flex-wrap gap-2">
              {KINDS.map((k) => (
                <Chip key={k} selected={kind === k} onClick={() => setKind(k)}>
                  {INCOME_KIND_LABELS[k]}
                </Chip>
              ))}
            </div>
          </div>

          {kind === 'incerta' && (
            <div className="space-y-2">
              <Label htmlFor="income-uncertain-from">Incerta a partir de</Label>
              <Input
                id="income-uncertain-from"
                type="month"
                value={uncertainFrom}
                onChange={(e) => setUncertainFrom(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Antes deste mês, a renda conta normalmente. A partir dele, vira um interruptor na Projeção.
              </p>
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-border px-3.5 py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Tem data de término</p>
                <p className="text-xs text-muted-foreground">Para rendas temporárias</p>
              </div>
              <Switch checked={hasEndMonth} onCheckedChange={setHasEndMonth} />
            </div>
            {hasEndMonth && (
              <Input
                type="month"
                value={endMonth}
                onChange={(e) => setEndMonth(e.target.value)}
                aria-label="Último mês recebido"
              />
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3">
            <div>
              <p className="text-sm font-medium text-foreground">É benefício (vale, flash)</p>
              <p className="text-xs text-muted-foreground">Benefícios nunca entram na sobra do mês</p>
            </div>
            <Switch checked={isBenefit} onCheckedChange={setIsBenefit} />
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
