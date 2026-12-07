import { useState } from 'react';
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory } from '../../types/domain';
import { formatBRL } from '../../lib/finance';
import { cn } from '../../lib/utils';
import { CATEGORY_COLORS } from './CategoryDonutChart';

interface CategoryBreakdownListProps {
  data: Record<string, number>;
}

export function CategoryBreakdownList({ data }: CategoryBreakdownListProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const entries = (Object.entries(data) as [ExpenseCategory, number][])
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">Nenhum gasto neste período.</p>
    );
  }

  const max = entries[0][1];

  return (
    <ul className="space-y-2">
      {entries.map(([category, value]) => {
        const isSelected = selected === category;
        const percentOfMax = Math.max((value / max) * 100, 6);
        return (
          <li key={category}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelected((prev) => (prev === category ? null : category))}
              className={cn(
                'relative flex w-full items-center justify-between overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                isSelected ? 'border-primary bg-primary/10' : 'border-border bg-card hover:bg-accent/50',
              )}
            >
              <span
                className="absolute inset-y-0 left-0 opacity-15"
                style={{ width: `${percentOfMax}%`, backgroundColor: CATEGORY_COLORS[category] }}
                aria-hidden
              />
              <span className="relative flex items-center gap-2 text-sm font-medium text-foreground">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[category] }}
                  aria-hidden
                />
                {EXPENSE_CATEGORY_LABELS[category]}
              </span>
              <span className="tabular-nums-amount relative text-sm font-semibold text-foreground">
                {formatBRL(value)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
