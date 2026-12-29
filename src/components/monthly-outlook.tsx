// Cartão do painel principal que mostra, de forma bem direta, se vai sobrar ou
// faltar dinheiro em cada um dos próximos meses — pensado pra responder rápido
// "dá pra guardar ou preciso me planejar?" sem precisar abrir a Projeção.

import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { cn } from '../lib/utils';
import { formatBRL, formatMonthLabel } from '../lib/finance';

export interface MonthlyOutlookItem {
  month: string;
  sobra: number;
  isCurrent: boolean;
}

export function MonthlyOutlookCard({ items }: { items: MonthlyOutlookItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quanto vai sobrar ou faltar</CardTitle>
        <p className="text-xs text-muted-foreground">
          Renda em dinheiro menos contas e gastos, mês a mês. Meses futuros usam a média dos
          gastos variáveis.
        </p>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {items.map((item) => {
            const positive = item.sobra >= 0;
            const [mesLabel, anoLabel] = formatMonthLabel(item.month).split(' de ');
            return (
              <div
                key={item.month}
                className={cn(
                  'flex min-w-[7.5rem] shrink-0 flex-col items-center gap-1 rounded-xl border px-3 py-2.5 text-center',
                  item.isCurrent ? 'border-primary bg-primary/5' : 'border-border',
                )}
              >
                <span className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
                  {mesLabel.slice(0, 3)}/{anoLabel.slice(-2)}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[0.65rem] font-semibold',
                    positive ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive',
                  )}
                >
                  {positive ? 'Sobra' : 'Falta'}
                </span>
                <span
                  className={cn(
                    'tabular-nums-amount text-sm font-bold',
                    positive ? 'text-success' : 'text-destructive',
                  )}
                >
                  {formatBRL(Math.abs(item.sobra))}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
