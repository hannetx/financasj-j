import { MonthSwitcher } from '../components/month-switcher';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { useMonth } from '../context/MonthContext';
import { useFinanceBundle } from '../hooks/useFinance';
import { formatBRL, getPersonBreakdown } from '../lib/finance';
import { OWNER_LABELS } from '../types/domain';
import type { Owner } from '../types/domain';

const OWNERS: Owner[] = ['jo', 'joao', 'casal'];

export function ByPerson() {
  const { month, setMonth } = useMonth();
  const { bills, billEntries, incomes, isLoading } = useFinanceBundle();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  const breakdown = getPersonBreakdown(bills, billEntries, incomes, month);
  const totalBills = OWNERS.reduce((s, o) => s + breakdown.bills[o], 0);
  const totalIncomes = OWNERS.reduce((s, o) => s + breakdown.incomes[o], 0);

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} onChange={setMonth} />

      <div className="grid gap-4 sm:grid-cols-3">
        {OWNERS.map((owner) => {
          const billShare = breakdown.bills[owner];
          const incomeShare = breakdown.incomes[owner];
          const billPercent = totalBills > 0 ? Math.round((billShare / totalBills) * 100) : 0;

          return (
            <Card key={owner}>
              <CardHeader>
                <CardTitle className="text-base font-semibold text-foreground">
                  {OWNER_LABELS[owner]}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div>
                  <p className="text-xs text-muted-foreground">Contas fixas no mês</p>
                  <p className="tabular-nums-amount text-xl font-bold text-foreground">
                    {formatBRL(billShare)}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${billPercent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{billPercent}% do total</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Renda em dinheiro no mês</p>
                  <p className="tabular-nums-amount text-xl font-bold text-success">
                    {formatBRL(incomeShare)}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Totais do casal</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 pt-0">
          <div>
            <p className="text-xs text-muted-foreground">Contas fixas</p>
            <p className="tabular-nums-amount text-lg font-bold text-foreground">
              {formatBRL(totalBills)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Renda em dinheiro</p>
            <p className="tabular-nums-amount text-lg font-bold text-success">
              {formatBRL(totalIncomes)}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
