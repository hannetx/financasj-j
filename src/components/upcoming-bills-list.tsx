import { CheckCircle2 } from 'lucide-react';
import type { UpcomingBill } from '../lib/finance';
import { formatBRL } from '../lib/finance';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { EmptyState } from './ui/empty-state';
import { OWNER_LABELS, type Category } from '../types/domain';
import { getCategoryLabel } from '../lib/categories';

interface UpcomingBillsListProps {
  items: UpcomingBill[];
  categories: Category[];
  onMarkPaid: (item: UpcomingBill) => void;
  isSaving?: boolean;
}

function formatDueDate(dueDate: string): string {
  const [, m, d] = dueDate.split('-');
  return `${d}/${m}`;
}

export function UpcomingBillsList({ items, categories, onMarkPaid, isSaving }: UpcomingBillsListProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-8 w-8" />}
        title="Nenhuma conta por vir"
        description="Tudo tranquilo nos próximos 7 dias."
      />
    );
  }

  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.bill.id} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{item.bill.name}</p>
            <p className="text-xs text-muted-foreground">
              {getCategoryLabel(categories, item.bill.category)} · {OWNER_LABELS[item.bill.owner]} · vence{' '}
              {formatDueDate(item.dueDate)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {item.overdue && <Badge variant="destructive">Atrasada</Badge>}
            <span className="tabular-nums-amount text-sm font-semibold text-foreground">
              {formatBRL(item.amount)}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSaving}
              onClick={() => onMarkPaid(item)}
            >
              Pagar
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
