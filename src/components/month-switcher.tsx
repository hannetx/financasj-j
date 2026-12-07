import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonths, formatMonthLabel } from '../lib/finance';
import type { MonthKey } from '../types/domain';
import { Button } from './ui/button';

interface MonthSwitcherProps {
  month: MonthKey;
  onChange: (month: MonthKey) => void;
}

export function MonthSwitcher({ month, onChange }: MonthSwitcherProps) {
  const label = formatMonthLabel(month);
  const capitalized = label.charAt(0).toUpperCase() + label.slice(1);

  return (
    <div className="flex items-center justify-between gap-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Mês anterior"
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft className="h-5 w-5" />
      </Button>
      <span className="text-base font-semibold text-foreground">{capitalized}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Próximo mês"
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight className="h-5 w-5" />
      </Button>
    </div>
  );
}
