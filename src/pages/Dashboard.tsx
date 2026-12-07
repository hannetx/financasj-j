import { useMemo } from 'react';
import { Banknote, CheckCircle2, Gift, HandCoins, Receipt } from 'lucide-react';
import { MonthSwitcher } from '../components/month-switcher';
import { SobraCard } from '../components/sobra-card';
import { StatCard } from '../components/stat-card';
import { UpcomingBillsList } from '../components/upcoming-bills-list';
import { MonthlyBarChart } from '../components/charts/MonthlyBarChart';
import { CategoryDonutChart } from '../components/charts/CategoryDonutChart';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { useMonth } from '../context/MonthContext';
import { useBillEntryMutation, useFinanceBundle } from '../hooks/useFinance';
import {
  expensesByCategoryForMonth,
  getMonthSummary,
  getUpcomingBills,
  lastMonthsTotals,
  dateToMonthKey,
} from '../lib/finance';

export function Dashboard() {
  const { month, setMonth } = useMonth();
  const { bills, billEntries, expenses, incomes, isLoading } = useFinanceBundle();
  const markPaid = useBillEntryMutation();
  const referenceDate = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return dateToMonthKey(today) === month ? today : `${month}-01`;
  }, [month]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const summary = getMonthSummary(bills, billEntries, expenses, incomes, month);
  const upcoming = getUpcomingBills(bills, billEntries, referenceDate, 7);
  const categoryTotals = expensesByCategoryForMonth(expenses, month);
  const monthlyTotals = lastMonthsTotals(bills, billEntries, expenses, month, 12);

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} onChange={setMonth} />

      <SobraCard sobra={summary.sobra} incomeCash={summary.incomeCash} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Contas fixas" value={summary.fixedTotal} icon={<Receipt className="h-4 w-4" />} />
        <StatCard label="Gastos variáveis" value={summary.variableTotal} icon={<HandCoins className="h-4 w-4" />} />
        <StatCard
          label="Já pago"
          value={summary.fixedPaid}
          tone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Ainda a pagar"
          value={summary.fixedPending}
          tone={summary.fixedPending > 0 ? 'destructive' : 'muted'}
          icon={<Banknote className="h-4 w-4" />}
        />
        <StatCard
          label="Benefícios do mês"
          value={summary.benefits}
          tone="muted"
          hint="Vale e iFood — não entram na sobra"
          icon={<Gift className="h-4 w-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Vence nos próximos 7 dias</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <UpcomingBillsList
            items={upcoming}
            isSaving={markPaid.isPending}
            onMarkPaid={(item) =>
              markPaid.mutate({
                billId: item.bill.id,
                month,
                changes: { status: 'pago' },
                fallbackAmount: item.amount,
              })
            }
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gastos totais dos últimos 12 meses</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <MonthlyBarChart data={monthlyTotals} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gastos por categoria no mês</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <CategoryDonutChart data={categoryTotals} />
        </CardContent>
      </Card>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}
