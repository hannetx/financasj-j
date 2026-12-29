import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, CheckCircle2, Gift, HandCoins, Receipt, TrendingDown, TrendingUp } from 'lucide-react';
import { PageMonthHeader } from '../components/year-month-nav';
import { StatCard } from '../components/stat-card';
import { Sparkline } from '../components/sparkline';
import { MonthBillsChecklist } from '../components/month-bills-checklist';
import { IncomeExpenseBarChart } from '../components/charts/IncomeExpenseBarChart';
import { IncomeExpenseLineChart } from '../components/charts/IncomeExpenseLineChart';
import { CategoryDonutChart } from '../components/charts/CategoryDonutChart';
import { CategoryShareRings } from '../components/charts/CategoryShareRings';
import { CategoryBreakdownList } from '../components/charts/CategoryBreakdownList';
import { SplitDayCard } from '../components/split-day-card';
import { MonthlyOutlookCard } from '../components/monthly-outlook';
import { ReserveNextMonthCard } from '../components/reserve-next-month-card';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { useMonth } from '../context/MonthContext';
import { useBillEntryMutation, useFinanceBundle } from '../hooks/useFinance';
import { cn } from '../lib/utils';
import {
  addMonths,
  dateToMonthKey,
  expensesByCategoryForMonth,
  expensesByCategoryForYear,
  formatBRL,
  getMonthBillsChecklist,
  getMonthSummary,
  getSplitDayCashFlow,
  lastMonthsTotals,
  monthlyIncomeExpenseForYear,
  splitMonthKey,
} from '../lib/finance';

const OUTLOOK_MONTHS = 6;

export function Dashboard() {
  const { month } = useMonth();
  const { bills, billEntries, expenses, incomes, incomeEntries, categories, splitDay, isLoading } =
    useFinanceBundle();
  const markPaid = useBillEntryMutation();
  const referenceDate = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return dateToMonthKey(today) === month ? today : `${month}-01`;
  }, [month]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const { year } = splitMonthKey(month);
  const summary = getMonthSummary(bills, billEntries, expenses, incomes, incomeEntries, month);
  const splitFlow = getSplitDayCashFlow(bills, billEntries, incomes, incomeEntries, month, {}, splitDay);
  const monthChecklist = getMonthBillsChecklist(bills, billEntries, month);
  const categoryTotalsMonth = expensesByCategoryForMonth(bills, billEntries, expenses, month);
  const categoryTotalsYear = expensesByCategoryForYear(bills, billEntries, expenses, year);
  const yearSeries = monthlyIncomeExpenseForYear(bills, billEntries, expenses, incomes, incomeEntries, year);
  const expenseHistory = lastMonthsTotals(bills, billEntries, expenses, month, 6).map((m) => m.total);
  const sobraHistory = yearSeries
    .filter((m) => m.month <= month)
    .slice(-6)
    .map((m) => m.income - m.expense);

  const sobraPositive = summary.sobra >= 0;
  const totalExpenseMonth = summary.fixedTotal + summary.variableTotal;

  const outlookItems = Array.from({ length: OUTLOOK_MONTHS }, (_, i) => {
    const m = addMonths(month, i);
    const s =
      i === 0
        ? summary
        : getMonthSummary(bills, billEntries, expenses, incomes, incomeEntries, m, {
            useEstimatedVariable: true,
          });
    return { month: m, sobra: s.sobra, isCurrent: i === 0 };
  });

  return (
    <div className="space-y-6">
      <PageMonthHeader />

      <ReserveNextMonthCard sobra={summary.sobra} fixedTotal={summary.fixedTotal} incomeCash={summary.incomeCash} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="overflow-hidden">
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                {sobraPositive ? (
                  <TrendingUp className="h-4 w-4 text-success" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-destructive" />
                )}
                Saldo do mês
              </div>
              <p
                className={cn(
                  'tabular-nums-amount mt-1 text-3xl font-extrabold',
                  sobraPositive ? 'text-success' : 'text-destructive',
                )}
              >
                {sobraPositive ? '' : '-'}
                {formatBRL(Math.abs(summary.sobra))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Renda em dinheiro: {formatBRL(summary.incomeCash)}
              </p>
            </div>
            <Sparkline values={sobraHistory} className="mt-1 shrink-0" />
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                <Receipt className="h-4 w-4" />
                Despesas do mês
              </div>
              <p className="tabular-nums-amount mt-1 text-3xl font-extrabold text-foreground">
                {formatBRL(totalExpenseMonth)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Contas fixas {formatBRL(summary.fixedTotal)} · Variáveis {formatBRL(summary.variableTotal)}
              </p>
            </div>
            <Sparkline values={expenseHistory} className="mt-1 shrink-0" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Já pago" value={summary.fixedPaid} tone="success" icon={<CheckCircle2 className="h-4 w-4" />} />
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
        <StatCard label="Gastos variáveis" value={summary.variableTotal} icon={<HandCoins className="h-4 w-4" />} />
      </div>

      <SplitDayCard splitFlow={splitFlow} />

      <MonthlyOutlookCard items={outlookItems} />

      <Card>
        <CardHeader>
          <CardTitle>Contas do mês, em ordem de vencimento</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <MonthBillsChecklist
            items={monthChecklist}
            categories={categories}
            today={referenceDate}
            isSaving={markPaid.isPending}
            onTogglePaid={(item) =>
              markPaid.mutate({
                billId: item.bill.id,
                month,
                changes: { status: item.status === 'pago' ? 'pendente' : 'pago' },
                fallbackAmount: item.amount,
              })
            }
          />
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <SectionHeader title="Análise mensal" hint={`Receita x despesa em ${year}`} />
        <CardContent className="pt-0">
          <IncomeExpenseBarChart data={yearSeries} />
        </CardContent>
      </Card>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle>Despesas no mês</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <CategoryDonutChart data={categoryTotalsMonth} categories={categories} />
          </CardContent>
        </Card>
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle>Despesas no ano</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <CategoryDonutChart data={categoryTotalsYear} categories={categories} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Participação na base anual</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <CategoryShareRings data={categoryTotalsYear} categories={categories} />
        </CardContent>
      </Card>

      <Card>
        <SectionHeader title="Detalhamento de despesas" linkTo="/gastos" linkLabel="Editar gastos" />
        <CardContent className="pt-0">
          <CategoryBreakdownList data={categoryTotalsMonth} categories={categories} />
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Receitas e despesas</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <IncomeExpenseLineChart data={yearSeries} />
        </CardContent>
      </Card>
    </div>
  );
}

function SectionHeader({
  title,
  hint,
  linkTo,
  linkLabel,
}: {
  title: string;
  hint?: string;
  linkTo?: string;
  linkLabel?: string;
}) {
  return (
    <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
      <div>
        <CardTitle>{title}</CardTitle>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {linkTo && linkLabel && (
        <Link
          to={linkTo}
          className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          {linkLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </CardHeader>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}
