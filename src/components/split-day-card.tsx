import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { cn } from '../lib/utils';
import { formatBRL } from '../lib/finance';
import type { HalfMonthFlow, SplitDayCashFlow } from '../lib/finance';

export function SplitDayCard({ splitFlow }: { splitFlow: SplitDayCashFlow }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Antes e depois do dia {splitFlow.splitDay}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 pt-0 sm:grid-cols-2">
        <HalfMonthCard title={`Até o dia ${splitFlow.splitDay}`} flow={splitFlow.before} />
        <HalfMonthCard title={`Dia ${splitFlow.splitDay} em diante`} flow={splitFlow.after} />
      </CardContent>
    </Card>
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
