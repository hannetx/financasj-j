import { useMemo } from 'react';
import { PageMonthHeader } from '../components/year-month-nav';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { useMonth } from '../context/MonthContext';
import { useFinanceBundle } from '../hooks/useFinance';
import { cn } from '../lib/utils';
import { daysInMonth, formatBRL, getCashFlowEvents, getSplitDayCashFlow, splitMonthKey } from '../lib/finance';
import type { HalfMonthFlow } from '../lib/finance';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function Calendar() {
  const { month } = useMonth();
  const { bills, billEntries, incomes, isLoading } = useFinanceBundle();

  const events = useMemo(
    () => getCashFlowEvents(bills, billEntries, incomes, month),
    [bills, billEntries, incomes, month],
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<number, typeof events>();
    for (const ev of events) {
      map.set(ev.day, [...(map.get(ev.day) ?? []), ev]);
    }
    return map;
  }, [events]);

  const { year, month: monthNum } = splitMonthKey(month);
  const totalDays = daysInMonth(month);
  const firstWeekday = useMemo(() => new Date(year, monthNum - 1, 1).getDay(), [year, monthNum]);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const flow = useMemo(() => {
    let runningBalance = 0;
    return events.map((ev) => {
      runningBalance += ev.type === 'renda' ? ev.amount : -ev.amount;
      return { ...ev, balance: runningBalance };
    });
  }, [events]);

  const splitFlow = useMemo(
    () => getSplitDayCashFlow(bills, billEntries, incomes, month),
    [bills, billEntries, incomes, month],
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageMonthHeader />

      <Card>
        <CardHeader>
          <CardTitle>Antes e depois do dia {splitFlow.splitDay}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 pt-0 sm:grid-cols-2">
          <HalfMonthCard title={`Até o dia ${splitFlow.splitDay}`} flow={splitFlow.before} />
          <HalfMonthCard title={`Dia ${splitFlow.splitDay} em diante`} flow={splitFlow.after} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: totalDays }, (_, i) => i + 1).map((day) => {
              const dayEvents = eventsByDay.get(day) ?? [];
              const dateIso = `${month}-${String(day).padStart(2, '0')}`;
              const isToday = dateIso === todayIso;
              const hasPending = dayEvents.some((e) => e.type === 'conta' && e.status === 'pendente');
              const hasPaid = dayEvents.some((e) => e.type === 'conta' && e.status === 'pago');
              const hasIncome = dayEvents.some((e) => e.type === 'renda');

              return (
                <div
                  key={day}
                  className={cn(
                    'flex min-h-14 flex-col items-center gap-1 rounded-xl border border-transparent px-1 py-1.5 text-sm',
                    isToday && 'border-primary bg-primary/5',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                      isToday ? 'bg-primary text-primary-foreground' : 'text-foreground',
                    )}
                  >
                    {day}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {hasIncome && <span className="h-1.5 w-1.5 rounded-full bg-success" aria-label="Entrada" />}
                    {hasPending && <span className="h-1.5 w-1.5 rounded-full bg-destructive" aria-label="Conta pendente" />}
                    {hasPaid && !hasPending && (
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" aria-label="Conta paga" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <LegendDot className="bg-success" label="Entrada de renda" />
            <LegendDot className="bg-destructive" label="Conta pendente" />
            <LegendDot className="bg-muted-foreground" label="Conta paga" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fluxo do mês</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {flow.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhum vencimento ou entrada neste mês.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {flow.map((ev, idx) => (
                <li key={`${ev.day}-${ev.label}-${idx}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                      {ev.day}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{ev.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {ev.type === 'renda' ? 'Entrada' : ev.status === 'pago' ? 'Conta paga' : 'Conta a pagar'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        'tabular-nums-amount text-sm font-semibold',
                        ev.type === 'renda' ? 'text-success' : 'text-foreground',
                      )}
                    >
                      {ev.type === 'renda' ? '+' : '-'} {formatBRL(ev.amount)}
                    </p>
                    <p
                      className={cn(
                        'tabular-nums-amount text-xs',
                        ev.balance >= 0 ? 'text-muted-foreground' : 'text-destructive',
                      )}
                    >
                      saldo {formatBRL(ev.balance)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-2 w-2 rounded-full', className)} />
      {label}
    </span>
  );
}

function HalfMonthCard({ title, flow }: { title: string; flow: HalfMonthFlow }) {
  const balancePositive = flow.balance >= 0;
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      <dl className="mt-2 space-y-1 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-muted-foreground">Renda</dt>
          <dd className="tabular-nums-amount font-medium text-success">{formatBRL(flow.income)}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-muted-foreground">Contas</dt>
          <dd className="tabular-nums-amount font-medium text-foreground">{formatBRL(flow.bills)}</dd>
        </div>
      </dl>
      <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
        <span className="text-xs text-muted-foreground">{balancePositive ? 'Sobra' : 'Falta'}</span>
        <span
          className={cn(
            'tabular-nums-amount text-base font-bold',
            balancePositive ? 'text-foreground' : 'text-destructive',
          )}
        >
          {formatBRL(Math.abs(flow.balance))}
        </span>
      </div>
    </div>
  );
}
