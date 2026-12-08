import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import { useFinanceBundle } from '../hooks/useFinance';
import {
  addMonths,
  compareMonthKeys,
  currentMonthKey,
  formatBRL,
  formatMonthLabel,
  getMonthSummary,
  incomeAmountForMonth,
  isIncomeToggleable,
} from '../lib/finance';
import { cn } from '../lib/utils';

export function Projection() {
  const { bills, billEntries, expenses, incomes, incomeEntries, isLoading } = useFinanceBundle();
  const [toggles, setToggles] = useState<Record<string, boolean>>({});

  const months = useMemo(() => {
    const base = currentMonthKey();
    return [addMonths(base, 1), addMonths(base, 2), addMonths(base, 3)];
  }, []);

  const toggleableIncomes = useMemo(
    () =>
      incomes.filter((income) =>
        months.some(
          (m) =>
            isIncomeToggleable(income, m) &&
            (!income.endMonth || compareMonthKeys(m, income.endMonth) <= 0),
        ),
      ),
    [incomes, months],
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-48 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Projeção dos próximos meses</h1>
        <p className="text-sm text-muted-foreground">
          Simule o que acontece se uma renda incerta ou temporária não se confirmar.
        </p>
      </div>

      {toggleableIncomes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Simulador de cenários</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {toggleableIncomes.map((income) => (
              <div
                key={income.id}
                className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3"
              >
                <div>
                  <Label htmlFor={`toggle-${income.id}`} className="font-medium">
                    {income.name}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {income.kind === 'incerta' ? 'Renda incerta' : 'Renda temporária'} ·{' '}
                    {formatBRL(incomeAmountForMonth(income, months[0], incomeEntries))}
                  </p>
                </div>
                <Switch
                  id={`toggle-${income.id}`}
                  checked={toggles[income.id] ?? true}
                  onCheckedChange={(checked) =>
                    setToggles((prev) => ({ ...prev, [income.id]: checked }))
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {months.map((month) => {
          const summary = getMonthSummary(bills, billEntries, expenses, incomes, incomeEntries, month, {
            toggles,
            useEstimatedVariable: true,
          });
          const positive = summary.sobra >= 0;
          const label = formatMonthLabel(month);

          return (
            <Card key={month}>
              <CardHeader>
                <CardTitle className="capitalize">{label}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div>
                  <p className="text-xs text-muted-foreground">Sobra prevista</p>
                  <p
                    className={cn(
                      'tabular-nums-amount text-2xl font-bold',
                      positive ? 'text-success' : 'text-destructive',
                    )}
                  >
                    {positive ? '' : '-'}
                    {formatBRL(Math.abs(summary.sobra))}
                  </p>
                </div>
                <dl className="space-y-1.5 text-sm">
                  <Row label="Renda em dinheiro" value={summary.incomeCash} />
                  <Row label="Contas fixas" value={-summary.fixedTotal} />
                  <Row label="Variáveis (estimado)" value={-summary.variableTotal} />
                </dl>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  const negative = value < 0;
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('tabular-nums-amount font-medium', negative ? 'text-destructive' : 'text-foreground')}>
        {negative ? '-' : ''}
        {formatBRL(Math.abs(value))}
      </dd>
    </div>
  );
}
