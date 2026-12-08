import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { cn } from '../lib/utils';
import { formatBRL } from '../lib/finance';
import type { HalfMonthFlow, SplitDayCashFlow } from '../lib/finance';

export function SplitDayCard({ splitFlow }: { splitFlow: SplitDayCashFlow }) {
  const { splitDay, before, after, reserve } = splitFlow;
  const freeBefore = before.balance - reserve;
  const coveredAfter = after.balance + reserve;
  // > 0 só quando de fato precisa guardar (reserve > 0) e nem toda a sobra de antes cobre.
  const shortfall = reserve > 0 ? reserve - before.balance : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Antes e depois do dia {splitDay}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="grid gap-3 sm:grid-cols-2">
          <HalfMonthCard
            title={`Até o dia ${splitDay}`}
            flow={before}
            reserve={reserve}
            freeBalance={freeBefore}
          />
          <HalfMonthCard
            title={`Dia ${splitDay} em diante`}
            flow={after}
            reserveReceived={reserve}
            freeBalance={coveredAfter}
          />
        </div>
        {shortfall > 0 && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
            Mesmo guardando tudo o que sobra até o dia {splitDay}, falta {formatBRL(shortfall)} pras contas
            que vencem depois dele.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function HalfMonthCard({
  title,
  flow,
  reserve = 0,
  reserveReceived = 0,
  freeBalance,
}: {
  title: string;
  flow: HalfMonthFlow;
  reserve?: number;
  reserveReceived?: number;
  freeBalance: number;
}) {
  const balancePositive = freeBalance >= 0;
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
        {reserve > 0 && (
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Guardar p/ depois</dt>
            <dd className="tabular-nums-amount font-medium text-amber-500">-{formatBRL(reserve)}</dd>
          </div>
        )}
        {reserveReceived > 0 && (
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Vem do que guardou</dt>
            <dd className="tabular-nums-amount font-medium text-amber-500">+{formatBRL(reserveReceived)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
        <span className="text-xs text-muted-foreground">{balancePositive ? 'Sobra' : 'Falta'}</span>
        <span
          className={cn(
            'tabular-nums-amount text-base font-bold',
            balancePositive ? 'text-foreground' : 'text-destructive',
          )}
        >
          {formatBRL(Math.abs(freeBalance))}
        </span>
      </div>
    </div>
  );
}
