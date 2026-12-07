// Navegação de Ano/Mês do app: uma lista vertical no sidebar do desktop, e uma
// faixa horizontal compacta no topo das telas no mobile. Troca o antigo
// "mês anterior/próximo" por seleção direta de ano e mês, como um painel de BI.

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { useMonth } from '../context/MonthContext';
import { useFinanceBundle } from '../hooks/useFinance';
import { currentMonthKey, formatMonthLabel, getAvailableYears, monthKeyOf, splitMonthKey } from '../lib/finance';

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function useYearMonth() {
  const { month, setMonth } = useMonth();
  const { bills, billEntries, expenses, incomes } = useFinanceBundle();
  const { year: selectedYear, month: selectedMonthNum } = splitMonthKey(month);

  const years = useMemo(() => {
    const anchorYear = splitMonthKey(currentMonthKey()).year;
    const base = getAvailableYears(bills, billEntries, expenses, incomes, anchorYear);
    return base.includes(selectedYear) ? base : [...base, selectedYear].sort((a, b) => a - b);
  }, [bills, billEntries, expenses, incomes, selectedYear]);

  function selectYear(year: number) {
    setMonth(monthKeyOf(year, selectedMonthNum));
  }

  function selectMonth(monthNum: number) {
    setMonth(monthKeyOf(selectedYear, monthNum));
  }

  return { selectedYear, selectedMonthNum, years, selectYear, selectMonth };
}

interface YearMonthNavProps {
  variant?: 'sidebar' | 'bar';
  className?: string;
}

export function YearMonthNav({ variant = 'sidebar', className }: YearMonthNavProps) {
  const { selectedYear, selectedMonthNum, years, selectYear, selectMonth } = useYearMonth();
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (variant !== 'bar') return;
    const selectedEl = scrollerRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    selectedEl?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [variant, selectedMonthNum, selectedYear]);

  if (variant === 'bar') {
    const yearIndex = years.indexOf(selectedYear);

    return (
      <div className={cn('flex items-center gap-2', className)}>
        <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-card px-1 py-1">
          <button
            type="button"
            aria-label="Ano anterior"
            disabled={yearIndex <= 0}
            onClick={() => selectYear(years[yearIndex - 1])}
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="w-12 text-center text-sm font-semibold text-foreground">{selectedYear}</span>
          <button
            type="button"
            aria-label="Próximo ano"
            disabled={yearIndex >= years.length - 1}
            onClick={() => selectYear(years[yearIndex + 1])}
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div ref={scrollerRef} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1">
          {MONTH_NAMES.map((name, i) => {
            const monthNum = i + 1;
            const selected = monthNum === selectedMonthNum;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={selected}
                onClick={() => selectMonth(monthNum)}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:bg-accent',
                )}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex gap-1.5">
        {years.map((year) => {
          const selected = year === selectedYear;
          return (
            <button
              key={year}
              type="button"
              aria-pressed={selected}
              onClick={() => selectYear(year)}
              className={cn(
                'flex-1 rounded-lg px-2 py-1.5 text-sm font-semibold transition-colors',
                selected
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              {year}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-0.5">
        {MONTH_NAMES.map((name, i) => {
          const monthNum = i + 1;
          const selected = monthNum === selectedMonthNum;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={selected}
              onClick={() => selectMonth(monthNum)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-left text-sm font-medium transition-colors',
                selected
                  ? 'bg-secondary text-secondary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Cabeçalho padrão de página com o mês selecionado: no desktop mostra só o
 * título (o mês é controlado pelo sidebar), no mobile mostra a faixa de
 * ano/mês. `children` é uma ação opcional (ex.: botão "Novo") ao final da linha.
 */
export function PageMonthHeader({ children }: { children?: ReactNode }) {
  const { month } = useMonth();
  const label = formatMonthLabel(month);
  const capitalized = label.charAt(0).toUpperCase() + label.slice(1);

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <h1 className="hidden text-xl font-bold text-foreground md:block">{capitalized}</h1>
        <YearMonthNav variant="bar" className="md:hidden" />
      </div>
      {children}
    </div>
  );
}
