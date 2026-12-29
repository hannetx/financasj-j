// Lista de contas do mês em ordem de vencimento, colorida por categoria — pensada
// pra ir descendo e marcando "pago" na mesma ordem que a planilha trazia.

import { CheckCircle2, Circle } from 'lucide-react';
import type { MonthBillChecklistItem } from '../lib/finance';
import { formatBRL } from '../lib/finance';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { EmptyState } from './ui/empty-state';
import { OWNER_LABELS, type Category } from '../types/domain';
import { getCategoryColor, getCategoryLabel } from '../lib/categories';
import { cn } from '../lib/utils';

interface MonthBillsChecklistProps {
  items: MonthBillChecklistItem[];
  categories: Category[];
  today: string;
  onTogglePaid: (item: MonthBillChecklistItem) => void;
  isSaving?: boolean;
}

function formatDueDay(dueDate: string): string {
  const [, , d] = dueDate.split('-');
  return d;
}

export function MonthBillsChecklist({ items, categories, today, onTogglePaid, isSaving }: MonthBillsChecklistProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-8 w-8" />}
        title="Nenhuma conta neste mês"
        description="Cadastre as contas em Contas para ver a lista aqui."
      />
    );
  }

  return (
    <ul className="divide-y divide-border">
      {items.map((item) => {
        const color = getCategoryColor(item.bill.category);
        const paid = item.status === 'pago';
        const overdue = !paid && item.dueDate < today;
        return (
          <li key={item.bill.id} className="flex items-center gap-3 py-2.5">
            <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', color.dot)} aria-hidden />
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums',
                color.bg,
                color.text,
              )}
              title={`Vence dia ${formatDueDay(item.dueDate)}`}
            >
              {formatDueDay(item.dueDate)}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn('truncate font-medium', paid ? 'text-muted-foreground line-through' : 'text-foreground')}>
                {item.bill.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {getCategoryLabel(categories, item.bill.category)} · {OWNER_LABELS[item.bill.owner]}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {overdue && <Badge variant="destructive">Atrasada</Badge>}
              <span
                className={cn(
                  'tabular-nums-amount text-sm font-semibold',
                  paid ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                {item.noValueYet ? '—' : formatBRL(item.amount)}
              </span>
              <Button
                type="button"
                size="icon"
                variant={paid ? 'ghost' : 'outline'}
                disabled={isSaving}
                title={paid ? 'Marcar como pendente de novo' : 'Marcar como paga'}
                onClick={() => onTogglePaid(item)}
              >
                {paid ? <CheckCircle2 className="h-4 w-4 text-success" /> : <Circle className="h-4 w-4" />}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
