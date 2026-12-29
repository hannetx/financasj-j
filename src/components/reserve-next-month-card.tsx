// Resposta direta pra "quanto dá pra guardar pro mês que vem": usa a sobra do
// mês (renda em dinheiro menos contas fixas e variáveis). Quando o mês fecha no
// vermelho, não finge que tem sobra — mostra a falta e, se as contas fixas
// sozinhas já passarem da renda, deixa isso explícito (não é só cortar lazer).

import { PiggyBank, TriangleAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { formatBRL } from '../lib/finance';
import { cn } from '../lib/utils';

interface ReserveNextMonthCardProps {
  sobra: number;
  fixedTotal: number;
  incomeCash: number;
}

export function ReserveNextMonthCard({ sobra, fixedTotal, incomeCash }: ReserveNextMonthCardProps) {
  const positive = sobra > 0;
  const fixedGap = fixedTotal - incomeCash;

  return (
    <Card className={cn(!positive && 'border-destructive/40')}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {positive ? <PiggyBank className="h-4 w-4 text-success" /> : <TriangleAlert className="h-4 w-4 text-destructive" />}
          Quanto guardar pro mês que vem
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 pt-0">
        {positive ? (
          <>
            <p className="tabular-nums-amount text-2xl font-extrabold text-success">{formatBRL(sobra)}</p>
            <p className="text-xs text-muted-foreground">
              Depois de pagar contas fixas e o gasto variável do mês, esse é o tanto que sobra pra guardar
              pro mês seguinte.
            </p>
          </>
        ) : (
          <>
            <p className="tabular-nums-amount text-2xl font-extrabold text-destructive">
              Falta {formatBRL(Math.abs(sobra))}
            </p>
            <p className="text-xs text-muted-foreground">
              Esse mês fecha no vermelho — não tem o que guardar, o foco é de onde tirar essa diferença.
            </p>
            {fixedGap > 0 && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                Só as contas fixas ({formatBRL(fixedTotal)}) já passam da renda em dinheiro (
                {formatBRL(incomeCash)}) em {formatBRL(fixedGap)} — cortar gasto variável sozinho não fecha
                essa conta.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
